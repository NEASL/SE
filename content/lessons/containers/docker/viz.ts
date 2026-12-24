// The drawings of the Docker lesson.
//
// The idea of "See it": a change in your code reaches a running container only through
// a new image and a new container. Nothing in this chain updates by itself.

import { arrow, box, column, figure, group, part, row, seeIt, stack } from '../../../../site/viz/kit.ts';

// --- See it: from your code to a container -----------------------------------

type Container = { name: string; version: number };

type State = {
  /** The version of the code in your folder. */
  code: number;
  /** The version inside the newest image. */
  image: number;
  containers: Container[];
  /** What happened last. It gets the accent colour and the words. */
  last: 'start' | 'change' | 'change-again' | 'build' | 'nothing-new' | 'run' | 'full' | 'remove' | 'empty';
};

/** The drawing has room for three containers. Each one keeps its name until it is removed. */
const NAMES = ['A', 'B', 'C'];

const isOld = (state: State) => (container: Container) => container.version < state.image;

function draw(state: State) {
  const { code, image, containers, last } = state;
  // An older image stays. The drawing shows the one before the newest, and every one that a container still uses.
  const older = new Set([image - 1, ...containers.map((container) => container.version)]);
  const olderImages = [...older].filter((version) => version > 0 && version < image).sort((a, b) => a - b);

  return column(
    part(
      'Your folder',
      group(
        box({ label: 'Dockerfile', note: 'the steps' }),
        box({ label: 'Your code', note: `version ${code}`, look: last === 'change' || last === 'change-again' ? 'now' : 'quiet', key: 'code' }),
      ),
    ),
    arrow('docker build', last === 'build' ? 'now' : 'quiet'),
    part(
      olderImages.length > 0 ? 'Images' : 'Image',
      group(
        ...olderImages.map((version) => box({ label: `order-service:${version}`, note: 'an older one', key: `image-${version}` })),
        box({
          label: `order-service:${image}`,
          note: 'Node.js, packages, code',
          look: last === 'build' || last === 'nothing-new' ? 'now' : 'topic',
          key: `image-${image}`,
          from: 'code',
        }),
      ),
    ),
    arrow('docker run', last === 'run' ? 'now' : 'quiet'),
    part(
      'Containers',
      group(
        ...NAMES.map((name) => {
          const container = containers.find((item) => item.name === name);
          if (!container) return box({ label: name, note: 'empty', look: 'dashed' });
          const isNewest = last === 'run' && containers.at(-1) === container;
          return box({ label: name, note: `version ${container.version}`, look: isNewest ? 'now' : 'topic', key: `container-${name}`, from: `image-${container.version}` });
        }),
      ),
    ),
  );
}

function words(state: State): string {
  const { code, image, containers, last } = state;
  const newest = containers.at(-1);
  switch (last) {
    case 'start':
      return 'Container A runs version 1 of the order service. Change the code, and watch which boxes stay the same.';
    case 'change':
      return `Only your folder has version ${code}. The image and the containers do not know about it yet.`;
    case 'change-again':
      return `You changed the code once more. Version ${code} is still only in your folder. Build an image to pack it.`;
    case 'build':
      return containers.some(isOld(state))
        ? `Docker packed version ${image} into a new image. The containers that were running still use an older one.`
        : `Docker packed version ${image} into a new image. No container runs it yet.`;
    case 'nothing-new':
      return 'Nothing changed since the last build. So Docker takes its work from last time, and you get the same image again.';
    case 'run':
      if (image < code) return `Container ${newest!.name} starts with version ${image}, because that is what the image holds. For version ${code} you must build first.`;
      return containers.some(isOld(state))
        ? `Container ${newest!.name} runs version ${image}. An older container next to it still runs its old version, until you remove it.`
        : `Container ${newest!.name} runs version ${image}. It is a fresh copy, started from the image.`;
    case 'full':
      return 'This drawing has room for three containers. Remove one first.';
    case 'remove':
      return 'The oldest container is gone, with every file it made. The image is still there, so you can start a new container at any time.';
    case 'empty':
      return 'There is no container to remove. Run one from the image.';
  }
}

export default seeIt<State>({
  kind: 'Build it',
  title: 'Bring a new version to your guests',
  start: { code: 1, image: 1, containers: [{ name: 'A', version: 1 }], last: 'start' },
  draw,
  words,
  controls: [
    {
      label: 'Change the code',
      tap: (state) => (state.code === state.image ? { ...state, code: state.code + 1, last: 'change' } : { ...state, last: 'change-again' }),
    },
    {
      label: 'Build an image',
      tap: (state) => ({ ...state, image: state.code, last: state.code === state.image ? 'nothing-new' : 'build' }),
    },
    {
      label: 'Run a container',
      tap: (state) => {
        const name = NAMES.find((item) => !state.containers.some((container) => container.name === item));
        if (!name) return { ...state, last: 'full' };
        return { ...state, containers: [...state.containers, { name, version: state.image }], last: 'run' };
      },
    },
    {
      label: 'Remove the oldest',
      tap: (state) => ({ ...state, containers: state.containers.slice(1), last: state.containers.length > 0 ? 'remove' : 'empty' }),
    },
  ],
});

// --- Still drawings in the text ----------------------------------------------

export const drawings = {
  /** The problem: the same code, and a different world around it. */
  'two-machines': () =>
    figure(
      row(
        box({
          label: 'Your laptop',
          note: 'It works',
          inside: [box({ label: 'Order service', look: 'topic' }), box({ label: 'Node.js 26' }), box({ label: 'Packages' })],
        }),
        box({
          label: 'Test server',
          note: 'It fails',
          inside: [box({ label: 'Order service', look: 'topic' }), box({ label: 'Node.js 18', look: 'now' }), box({ label: 'No packages', look: 'dashed' })],
        }),
      ),
      'The code is the same on both machines. The server has an older Node.js, and the packages that the app uses are missing.',
    ),

  /** How it works: two containers share one image and one kernel. */
  layers: () =>
    figure(
      stack(
        row(
          box({ label: 'Container A', inside: box({ label: 'Its own thin layer', look: 'now' }) }),
          box({ label: 'Container B', inside: box({ label: 'Its own thin layer', look: 'now' }) }),
        ),
        box({
          label: 'Image order-service:1',
          note: 'read only, both containers share it',
          look: 'topic',
          inside: [box({ label: 'Your code' }), box({ label: 'Packages' }), box({ label: 'Node.js and a small Linux', note: 'the base image' })],
        }),
        box({ label: 'Linux kernel of the host', note: 'every container uses the same one' }),
      ),
      'Two containers start from one image and share its layers. Each container has one thin layer of its own on top. There is one kernel for all of them.',
    ),
};

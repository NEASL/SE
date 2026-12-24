// Starts a new lesson. All parts and titles are there, and each one says in a hint what belongs in it: see scripts/lesson-form.ts.
//
//   npm run new -- containers alpine          the lesson for a topic that is in content/topics.yml
//   npm run new -- containers podman 2        a new topic on level 2, together with its lesson
//   npm run new -- containers podman 2 topic  only the new topic. Its lesson comes later
//
// A new topic gets a free place on the map, close to the other topics of its area. The old ones do not move.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { Topic } from '../site/types.ts';
import { Problems, readAreas, readTopics } from './content.ts';
import { EMPTY_LESSON } from './lesson-form.ts';

const TOPICS = 'content/topics.yml';
const REPORT = 'docs/NOTICED.md';

const [area = '', id = '', level = '', only = ''] = process.argv.slice(2);
const problems = new Problems();
const areas = readAreas(problems);
const topics = readTopics(areas, problems);
problems.stopIfAny();

function stop(text: string): never {
  console.error(text);
  process.exit(1);
}

if (!areas.some((item) => item.id === area)) stop(`There is no area "${area}". Use one of these: ${areas.map((item) => item.id).join(', ')}.`);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) stop('The id needs small letters, numbers and "-", like "docker-on-mac".');

// --- The topic ---------------------------------------------------------------

/** Looks at many places around the area, and takes the free one that is closest to the other topics. */
function freePlace(): [number, number] {
  const own = topics.filter((topic) => topic.area === area);
  const others = topics.filter((topic) => topic.area !== area);
  const xs = (own.length > 0 ? own : topics).map((topic) => topic.place[0]);
  const ys = (own.length > 0 ? own : topics).map((topic) => topic.place[1]);
  if (own.length === 0) return [Math.round((Math.min(...xs) + Math.max(...xs)) / 2), Math.max(...ys) + 200]; // the first topic of an area: below the map

  const nearest = (list: Topic[], x: number, y: number) => Math.min(...list.map(({ place }) => Math.hypot(place[0] - x, place[1] - y)));
  let best: [number, number] = [0, 0];
  let least = Infinity;
  for (let x = Math.min(...xs) - 160; x <= Math.max(...xs) + 160; x += 10) {
    for (let y = Math.min(...ys) - 120; y <= Math.max(...ys) + 120; y += 10) {
      // A name is wide and low, so a topic needs more room on its left and right than above and below.
      const hasRoom = topics.every(({ place }) => Math.hypot((place[0] - x) / 1.6, place[1] - y) >= 90);
      const isInOwnArea = nearest(others, x, y) > nearest(own, x, y) + 40;
      const sum = own.reduce((total, { place }) => total + Math.hypot(place[0] - x, place[1] - y), 0);
      if (hasRoom && isInOwnArea && sum < least) [best, least] = [[x, y], sum];
    }
  }
  if (least === Infinity) stop(`There is no free place near "${area}". Choose a place yourself, and add the topic by hand.`);
  return best;
}

let topic = topics.find((item) => item.id === id);
if (topic && topic.area !== area) stop(`"${id}" exists already, in the area "${topic.area}".`);
if (!topic) {
  if (!['1', '2', '3'].includes(level)) stop(`"${id}" is a new topic. Add its level at the end: 1, 2 or 3.`);
  const entry = `- id: ${id}
  title:
  short:
  area: ${area}
  level: ${level}
  track: now
  status: coming
  origin: inbox
  needs: []
  related: []
  place: [${freePlace().join(', ')}]
`;
  const text = readFileSync(TOPICS, 'utf8');
  const next = text.indexOf(`# --- Level ${Number(level) + 1}`);
  writeFileSync(TOPICS, next < 0 ? `${text.trimEnd()}\n\n${entry}` : `${text.slice(0, next)}${entry}\n${text.slice(next)}`);
  console.log(`${TOPICS}: "${id}" stands at the end of level ${level}. Move it to its best place on the path, and fill in the title, the meaning and the connections.`);
}
if (only === 'topic') process.exit(0);

// --- The lesson --------------------------------------------------------------

const VIZ = `// The drawings of this lesson. All parts are in site/viz/kit.ts.
//
// The idea of "See it": <one sentence>

import { arrow, box, flow, seeIt } from '../../../../site/viz/kit.ts';

type State = { isOn: boolean };

export default seeIt<State>({
  kind: 'Switch',
  title: 'With and without',
  start: { isOn: false },
  draw: ({ isOn }) => flow(box({ label: 'Before' }), arrow(), box({ label: isOn ? 'With' : 'Without', look: isOn ? 'topic' : 'dashed' })),
  words: ({ isOn }) => (isOn ? 'This is the picture with it.' : 'This is the picture without it.'),
  controls: [
    { label: 'Without', tap: () => ({ isOn: false }), on: ({ isOn }) => !isOn },
    { label: 'With', tap: () => ({ isOn: true }), on: ({ isOn }) => isOn },
  ],
});

/** Still drawings for the text. "::drawing name" in lesson.md shows them. */
export const drawings = {};
`;

const folder = `content/lessons/${area}/${id}`;
if (existsSync(folder)) stop(`${folder} exists already. I do not write over it.`);
mkdirSync(folder, { recursive: true });
writeFileSync(`${folder}/lesson.md`, EMPTY_LESSON);
writeFileSync(`${folder}/viz.ts`, VIZ);

// The designer looks at every new lesson with fresh eyes. This line tells them.
writeFileSync(REPORT, `${readFileSync(REPORT, 'utf8').trimEnd()}\n- [visual] ${id}: this lesson is new. Look at its drawings, and at its place on the map, with fresh eyes.\n`);

console.log(`${folder}: fill in lesson.md and viz.ts. Then change the topic in ${TOPICS}: "status: ready", "checked" and "added".`);
console.log(`${REPORT}: there is a line for the designer.`);

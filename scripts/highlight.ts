// Colours for code. The design allows only three: normal text, muted for comments, accent for key words.

import { escapeHtml } from '../site/html.ts';

// Each rule finds a comment, a key word, or a text between quotes. Text between quotes stays as it is.
const DOCKERFILE = /(?<comment>^[ \t]*#.*$)|(?<text>"[^"\n]*")|(?<key>^(?:FROM|RUN|CMD|COPY|ADD|WORKDIR|USER|ENV|ARG|EXPOSE|ENTRYPOINT|HEALTHCHECK|LABEL|VOLUME)\b)/gm;
// In a shell the key word is the first word of a command. A line after a "\" is not a new command.
const SHELL = /(?<comment>(?<=^|\s)#.*$)|(?<text>"[^"]*"|'[^']*')|(?<key>(?<=(?:^|[|&;]|\$\()[ \t]*)(?<!\\\n[ \t]*)[a-z][\w.-]*)/gm;
const SCRIPT = /(?<comment>\/\/.*$)|(?<text>"[^"\n]*"|'[^'\n]*'|`[^`]*`)|(?<key>\b(?:async|await|break|case|class|const|else|export|extends|for|from|function|if|import|interface|let|new|return|switch|throw|try|catch|type|while|public|private|static|final|void|record)\b)/gm;
// In a page the key words are the names of the elements, in a style file the selectors, and in JSON the names.
const HTML = /(?<comment><!--[\s\S]*?-->)|(?<text>"[^"\n]*")|(?<key>(?<=<\/?)[a-z][\w-]*)/gi;
const CSS = /(?<comment>\/\*[\s\S]*?\*\/)|(?<text>"[^"\n]*")|(?<key>@[\w-]+|^[ \t]*[^\s{}@;/][^{};]*(?=\{))/gm;
const JSON_FILE = /(?<key>"[^"\n]*"(?=\s*:))|(?<text>"[^"\n]*")/g;
const YAML = /(?<comment>(?<=^|\s)#.*$)|(?<key>^[ \t-]*[\w./-]+(?=:(?:\s|$)))|(?<text>"[^"\n]*"|'[^'\n]*')/gm;

const RULES: Record<string, RegExp> = {
  dockerfile: DOCKERFILE,
  bash: SHELL,
  sh: SHELL,
  zsh: SHELL,
  js: SCRIPT,
  ts: SCRIPT,
  tsx: SCRIPT,
  java: SCRIPT,
  html: HTML,
  css: CSS,
  json: JSON_FILE,
  yaml: YAML,
};

export function highlight(code: string, language: string): string {
  const rule = RULES[language];
  if (!rule) return escapeHtml(code);

  let result = '';
  let last = 0;
  for (const match of code.matchAll(rule)) {
    const { comment, key } = match.groups ?? {};
    result += escapeHtml(code.slice(last, match.index));
    const text = escapeHtml(match[0]);
    result += comment ? `<span class="code-comment">${text}</span>` : key ? `<span class="code-key">${text}</span>` : text;
    last = match.index + match[0].length;
  }
  return result + escapeHtml(code.slice(last));
}

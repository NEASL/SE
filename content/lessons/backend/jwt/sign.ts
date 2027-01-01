// A real signature, small enough to read. The drawing calculates with it in the browser,
// so the token on the page is the same one that byhand.js in the lesson prints.
// We compared it with the signatures of Node.js, for random texts of every length up to 300 bytes.

const bytesOf = (text: string): number[] => [...new TextEncoder().encode(text)];

/** The first 32 bits after the point of a root. SHA-256 takes its fixed numbers from the first prime numbers. */
const PRIMES = Array.from({ length: 312 }, (_, number) => number).filter((number) => number > 1 && !Array.from({ length: number }, (_, by) => by).some((by) => by > 1 && number % by === 0));
const fraction = (root: number): number => ((root - Math.floor(root)) * 2 ** 32) | 0;
const START = PRIMES.slice(0, 8).map((prime) => fraction(Math.sqrt(prime)));
const KEYS = PRIMES.slice(0, 64).map((prime) => fraction(Math.cbrt(prime)));

/** SHA-256: any number of bytes goes in, and 32 bytes come out. */
function sha256(bytes: number[]): number[] {
  const padded = [...bytes, 0x80];
  while (padded.length % 64 !== 56) padded.push(0);
  const bits = bytes.length * 8;
  for (let shift = 56; shift >= 0; shift -= 8) padded.push(Math.floor(bits / 2 ** shift) & 255);
  const turn = (value: number, by: number): number => (value >>> by) | (value << (32 - by));

  const result = [...START];
  for (let at = 0; at < padded.length; at += 64) {
    const word = Array.from({ length: 16 }, (_, index) => padded.slice(at + index * 4, at + index * 4 + 4).reduce((sum, byte) => (sum << 8) | byte, 0));
    for (let index = 16; index < 64; index += 1) {
      const [a, b] = [word[index - 15]!, word[index - 2]!];
      word.push((word[index - 16]! + (turn(a, 7) ^ turn(a, 18) ^ (a >>> 3)) + word[index - 7]! + (turn(b, 17) ^ turn(b, 19) ^ (b >>> 10))) | 0);
    }
    let [a, b, c, d, e, f, g, h] = result as [number, number, number, number, number, number, number, number];
    word.forEach((value, index) => {
      const one = (h + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + ((e & f) ^ (~e & g)) + KEYS[index]! + value) | 0;
      const two = ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [a, b, c, d, e, f, g, h] = [(one + two) | 0, a, b, c, (d + one) | 0, e, f, g];
    });
    [a, b, c, d, e, f, g, h].forEach((value, index) => { result[index] = (result[index]! + value) | 0; });
  }
  return result.flatMap((value) => [24, 16, 8, 0].map((shift) => (value >>> shift) & 255));
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** base64url: every three bytes become four letters, and all of them may stand in an address. */
function lettersOf(bytes: number[]): string {
  let letters = '';
  for (let at = 0; at < bytes.length; at += 3) {
    const three = bytes.slice(at, at + 3);
    const number = ((three[0]! << 16) | ((three[1] ?? 0) << 8) | (three[2] ?? 0)) >>> 0;
    letters += [18, 12, 6, 0].slice(0, three.length + 1).map((shift) => LETTERS[(number >>> shift) & 63]).join('');
  }
  return letters;
}

export const base64url = (text: string): string => lettersOf(bytesOf(text));

/** HMAC: a hash of the text and a secret together. Without the secret, nobody gets the same one. */
export function sign(text: string, secret: string): string {
  const long = bytesOf(secret);
  const key = long.length > 64 ? sha256(long) : long;
  const mixed = (by: number): number[] => Array.from({ length: 64 }, (_, index) => (key[index] ?? 0) ^ by);
  return lettersOf(sha256([...mixed(0x5c), ...sha256([...mixed(0x36), ...bytesOf(text)])]));
}

// The music of the films: where each piece comes from, where its beats are, and which part of it a film plays.
// The files are not part of the repository. Each belongs at `file`, from the page at `source`.
export const BPM = 140;

const MIXKIT = { license: "Mixkit Stock Music Free License", terms: "https://mixkit.co/license/#musicFree" };
// `first` is the time of beat 0 in the file, `beats` its length, `drops` the beats its drops are on.
export const TRACKS = {
  snapshots: { title: "Snapshots", author: "Ahjay Stelino", file: "public/music/snapshots.mp3", source: "https://mixkit.co/free-stock-music/snapshots-90/", ...MIXKIT, bpm: 140, first: -0.004, beats: 240, drops: [40, 168] },
  manuela: { title: "Manuela", author: "Eugenio Mininni", file: "public/music/manuela.mp3", source: "https://mixkit.co/free-stock-music/manuela-626/", ...MIXKIT, bpm: 140, first: 0, beats: 464, drops: [112, 336] },
};

// Where a film opens its second scene. The drop comes with it.
const SCENE = 12;
// What each film plays, in the order they are posted in: a piece, and which of its drops. Neighbours never play the same piece, and a piece comes back with another drop.
const ORDER = [
  ["main", "manuela", 112],
  ["short-01-flagship", "snapshots", 168],
  ["short-02-by-hand", "manuela", 336],
  ["short-06-four-steps", "snapshots", 40],
  ["short-04-payouts", "manuela", 112],
  ["short-05-start-free", "snapshots", 168],
  ["short-03-switch", "manuela", 336],
  ["short-07-order-waits", "snapshots", 40],
  ["short-08-username", "manuela", 112],
  ["short-10-network", "snapshots", 168],
  ["short-15-refund", "manuela", 336],
  ["short-16-thirty-days", "snapshots", 40],
  ["short-09-themes", "manuela", 112],
  ["short-11-payments", "snapshots", 168],
  ["short-12-supporters", "manuela", 336],
  ["short-13-weekend-sale", "snapshots", 40],
  ["short-14-reward", "manuela", 112],
];
for (const [i, [id, name, drop]] of ORDER.entries()) {
  if (!TRACKS[name].drops.includes(drop)) throw new Error(`${name} has no drop on beat ${drop}`);
  if (ORDER[i - 1]?.[1] === name) throw new Error(`${ORDER[i - 1][0]} and ${id} play the same piece`);
}
// One run of a piece per film, without a cut: from this beat on, for as long as the film is.
export const PLAYS = Object.fromEntries(ORDER.map(([id, name, drop]) => [id, [name, drop - SCENE]]));
export const playsOf = (id) => PLAYS[id.startsWith("main") ? "main" : id];

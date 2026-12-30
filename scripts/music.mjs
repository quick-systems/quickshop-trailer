// The music of the films: where each piece comes from, where its beats are, and which part of it a film plays.
// The files are not part of the repository. Each belongs at `file`, from the page at `source`.
export const BPM = 140;

const MIXKIT = { license: "Mixkit Stock Music Free License", terms: "https://mixkit.co/license/#musicFree" };
// `first` is the time of beat 0 in the file, `beats` its length, `drops` the beats its drops are on, or where it lifts into a fuller part.
export const TRACKS = {
  snapshots: { title: "Snapshots", author: "Ahjay Stelino", file: "public/music/snapshots.mp3", source: "https://mixkit.co/free-stock-music/snapshots-90/", ...MIXKIT, bpm: 140, first: -0.004, beats: 240, drops: [40, 168] },
  manuela: { title: "Manuela", author: "Eugenio Mininni", file: "public/music/manuela.mp3", source: "https://mixkit.co/free-stock-music/manuela-626/", ...MIXKIT, bpm: 140, first: 0, beats: 464, drops: [112, 176, 232] },
};

// What each film plays, in the order they are posted in: a piece, and which of its drops. The drop lands on the big moment of the film. Neighbours never play the same piece.
const ORDER = [
  ["short-01-flagship", "snapshots", 168],
  ["short-02-by-hand", "manuela", 112],
  ["short-03-switch", "snapshots", 40],
  ["short-04-payouts", "manuela", 112],
  ["short-05-start-free", "snapshots", 168],
  ["short-06-four-steps", "manuela", 232],
  ["short-07-order-waits", "snapshots", 40],
  ["short-08-username", "manuela", 112],
  ["short-09-themes", "snapshots", 168],
  ["short-10-network", "manuela", 176],
  ["short-11-payments", "snapshots", 40],
  ["short-12-supporters", "manuela", 112],
  ["short-13-weekend-sale", "snapshots", 168],
  ["short-14-reward", "manuela", 112],
  ["short-15-refund", "snapshots", 40],
  ["short-16-thirty-days", "manuela", 112],
  ["main", "manuela", 112],
];
for (const [i, [id, name, drop]] of ORDER.entries()) {
  if (!TRACKS[name].drops.includes(drop)) throw new Error(`${name} has no drop on beat ${drop}`);
  if (i < 16 && ORDER[i - 1]?.[1] === name) throw new Error(`${ORDER[i - 1][0]} and ${id} play the same piece`);
}
// One run of a piece per film, without a cut: which one, and the beat its drop is on.
export const playsOf = (id) => ORDER.find(([name]) => name === (id.startsWith("main") ? "main" : id)).slice(1);

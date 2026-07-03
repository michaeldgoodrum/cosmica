// Geometry for the constellation map: how a match's compatibility score
// becomes the size and the distance of its star. Pure functions, kept out of
// the component so they can be unit-tested.

// Star size scales with compatibility score.
export const starRadius = (score) => 5 + Math.max(0, score - 70) * 0.22;

// Distance from "you": the day's best match sits closest, the weakest sits
// farthest. Normalized within today's matches — daily scores tend to cluster
// in a narrow band, so an absolute mapping would look uniform.
export const NEAR = 115;
export const FAR = 215;

export const starDistances = (scores) => {
  const min = Math.min(...scores);
  const span = Math.max(...scores) - min;
  return scores.map((s) =>
    span === 0 ? (NEAR + FAR) / 2 : FAR - ((s - min) / span) * (FAR - NEAR)
  );
};

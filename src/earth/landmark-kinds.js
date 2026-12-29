// Landmark models that can stand on a continent (built in src/earth/landmarks.js).
// Kept free of three.js so the Node content loader can import it.
export const LANDMARK_KINDS = Object.freeze(['volcano', 'mountain', 'rainbow', 'tree', 'acacia', 'giraffe', 'tower', 'house']);

// Small models scattered around a continent's landmarks to fill the land.
export const FILLER_KINDS = Object.freeze(['tree', 'acacia', 'tower', 'house']);

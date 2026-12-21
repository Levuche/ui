/**
 * What each example picture shows (levuche.com/examples/<name>.jpg), so its
 * alt text says what is in that picture, not what its category is about
 * (app#1240). A new picture needs its line here; e2e/examples.spec.ts checks it.
 */
export const EXAMPLE_PICTURE_ALTS: Record<string, string> = {
  'art-1': 'An illustration of a framed picture of mountains',
  'art-2': 'An illustration of a paint palette and a brush',
  'art-3': 'An illustration of a camera',
  'art-4': 'An illustration of a round clay vase',
  'beauty-1': 'An illustration of a lipstick',
  'beauty-2': 'An illustration of a hand mirror',
  'beauty-3': 'An illustration of two bottles of nail polish',
  'beauty-4': 'An illustration of a dress on a hanger',
  'coaching-1': 'An illustration of a stack of books',
  'coaching-2': 'An illustration of a glowing light bulb',
  'coaching-3': 'An illustration of a bar chart going up',
  'coaching-4': 'An illustration of two speech bubbles',
  'digital-1': 'An illustration of a phone with cards on its screen',
  'digital-2': 'An illustration of a pointer with sparkles',
  'digital-3': 'An illustration of an open folder',
  'digital-4': 'An illustration of a grid of app tiles',
  'fitness-1': 'An illustration of a dumbbell',
  'fitness-2': 'An illustration of a rolled-up exercise mat',
  'fitness-3': 'An illustration of a running track',
  'fitness-4': 'An illustration of a water bottle',
  'food-1': 'An illustration of a steaming bowl of food',
  'food-2': 'An illustration of a loaf of bread',
  'food-3': 'An illustration of a steaming cup on a saucer',
  'food-4': 'An illustration of a plate of food',
  'local-1': 'An illustration of a little shop front',
  'local-2': 'An illustration of a takeaway coffee cup',
  'local-3': 'An illustration of a map with a pin',
  'local-4': 'An illustration of a bicycle',
  'music-1': 'An illustration of a vinyl record',
  'music-2': 'An illustration of sound waves',
  'music-3': 'An illustration of a microphone',
  'music-4': 'An illustration of a speaker and a music note',
  'travel-1': 'An illustration of mountains and the sun',
  'travel-2': 'An illustration of a plane in the sky',
  'travel-3': 'An illustration of a suitcase',
  'travel-4': 'An illustration of the sun setting over the sea',
  'writers-1': 'An illustration of a studio microphone',
  'writers-2': 'An illustration of an open book',
  'writers-3': 'An illustration of a sealed envelope',
  'writers-4': 'An illustration of headphones',
};
/** What example picture `name` shows, as its alt text. */
export const pictureAlt = (name: string) =>
  EXAMPLE_PICTURE_ALTS[name] ?? 'An illustration';
/**
 * A short song and video that play, served beside the pictures on
 * levuche.com: an example's player shouldn't point at a file that isn't there.
 */
export const SAMPLE_SONG = '/examples/sample-song.mp3';
export const SAMPLE_VIDEO = '/examples/sample-video.mp4';

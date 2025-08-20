// A map of sound names to their audio objects
const sounds: { [key: string]: HTMLAudioElement } = {};
let isMuted = false;

// Preload sounds for better performance
export const preloadSounds = () => {
  sounds.correct = new Audio('/sounds/correct.mp3');
  sounds.incorrect = new Audio('/sounds/incorrect.mp3');
  sounds.click = new Audio('/sounds/click.mp3');

  // Set volumes if needed
  sounds.click.volume = 0.5;
};

export const playSound = (soundName: 'correct' | 'incorrect' | 'click') => {
  if (isMuted) return; // Don't play sound if muted

  const sound = sounds[soundName];
  if (sound) {
    // Rewind to the start in case it's played again quickly
    sound.currentTime = 0;
    sound.play().catch(error => console.error(`Error playing sound: ${soundName}`, error));
  }
};

// New function to toggle the mute state
export const toggleMute = (): boolean => {
  isMuted = !isMuted;
  return isMuted;
};
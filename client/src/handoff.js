// Passes a workout you've just started straight to the log screen, so it opens without loading.
// Used once: coming back to the workout later loads it from the server as usual.
let waiting = null;

export const handOff = (workout, exercises) => { waiting = { workout, exercises }; };

export const takeHandOff = (id) => {
  const found = String(waiting?.workout.id) === String(id) ? waiting : null;
  waiting = null;
  return found;
};

// What's on the log screen but not saved yet, so you can visit another tab and come back.
// Kept until you finish or delete the workout, or refresh the page.
export const drafts = new Map();

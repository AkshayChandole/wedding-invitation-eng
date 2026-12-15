/*
 * ─────────────────────────────────────────────────────────────
 *  Wedding details — edit this file only.
 *  Everything on the page is filled in from these values.
 * ─────────────────────────────────────────────────────────────
 */
window.WEDDING = {
  groom: {
    name: "Sanket",
    parents: "Son of Mrs. Anjali & Mr. Shashikant Papat",
  },
  bride: {
    name: "Saloni",
    parents: "Daughter of Mrs. Dipali & Mr. Dipak Sambherao",
  },

  // Letters shown on the wax seal of the envelope.
  monogram: ["S", "S"],

  // Main ceremony (muhurat). Use ISO format with the India offset.
  date: "2027-01-24T12:30:00+05:30",
  // How long the main ceremony lasts, used for "Add to calendar".
  durationHours: 3,
  timeZone: "Asia/Kolkata",

  // Leave empty to use the placeholder frame.
  coupleImage: "images/sanket-saloni.webp",

  // theme: haldi | sangeet | vaidik | varmala | mehendi | reception
  events: [
    { name: "Haldi",   theme: "haldi",   date: "2027-01-23T16:30:00+05:30", venue: "Kalyan Celebrations" },
    { name: "Sangeet", theme: "sangeet", date: "2027-01-23T19:30:00+05:30", venue: "Kalyan Celebrations" },
    { name: "Vaidik",  theme: "vaidik",  date: "2027-01-24T07:30:00+05:30", venue: "Kalyan Celebrations" },
    { name: "Varmala", theme: "varmala", date: "2027-01-24T12:30:00+05:30", venue: "Kalyan Celebrations" },
  ],

  venue: {
    name: "Kalyan Celebrations",
    city: "Chhatrapati Sambhajinagar",
    address: "Kalyan Celebrations, Paithan Rd, opp. Walmi, Kanchanwadi, Chhatrapati Sambhajinagar, Maharashtra 431011",
  },

  // Signature at the bottom of the page.
  familyName: "the Papat and Sambherao families",

  // Background music. Starts when the envelope is tapped and loops.
  // Leave empty ("") for no music.
  music: "audio/song.m4a",
};

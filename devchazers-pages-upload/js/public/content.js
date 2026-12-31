/* Text and extras for the public site that do not live in the database.
   Games, pages and settings still come from the admin panel. */

/* PUBLIC values only (same as js/config.js, which the admin panel uses). */
export const SUPABASE = {
  url: 'https://pjhbydoodxfbkzqfelfz.supabase.co',
  anon: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBqaGJ5ZG9vZHhmYmt6cWZlbGZ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM4ODk1NDIsImV4cCI6MjEwOTQ2NTU0Mn0.Msu5hpOzSbRVDvozK7rOmrelAtUgqbBmaZObWpEbfyc'
};
export const ORIGIN = 'https://devchazers.site';
export const EMAIL = 'contact@devchazers.site';

/* Small copies of screenshots, made by tools/optimise-golf-images.mjs.
   A new game needs nothing here: its uploaded images are used as they are. */
export const SMALL_SHOTS = {
  'multiplayer-golf': ['1793904163048-4e20e6', '1793904182119-z0mjoh', '1793904178535-wsk9wx', '1793904180724-5jqol6', '1793904176893-rqo0ky']
};
export const SMALL_ICONS = { 'multiplayer-golf': ['1796997761208-nxyhhz'] };

/* Optional captions per game: file name of the screenshot, title, text. */
export const FEATURES = {
  'multiplayer-golf': [
    ['1793904163048-4e20e6', 'Play solo or with friends', 'Take on solo levels, or start a match with people you know.'],
    ['1793904182119-z0mjoh', 'Team up', 'Invite friends and play as a duo, trio or squad.'],
    ['1793904178535-wsk9wx', 'Finish daily quests', 'New goals every day, with coins for each one you clear.'],
    ['1793904180724-5jqol6', 'Unlock your style', 'Spend your coins on new golfers and balls.'],
    ['1793904176893-rqo0ky', 'Climb the leaderboard', 'Win cups and see how you rank against everyone else.']
  ]
};

/* News comes from Admin > Website Pages: any published page whose address
   starts with "news-" or "devlog-". These two show until there is more. */
export const BUILTIN_NEWS = [
  {
    slug: 'golf-course-multiplayer-is-out', kind: 'news', date: '2026-11-05', title: 'Golf Course Multiplayer is out now',
    image: { game: 'multiplayer-golf', id: '1793904163048-4e20e6' },
    excerpt: 'Our first game is on Google Play. It is free, and you can play it solo or with friends.',
    html: '<p>Our first game is here. Golf Course Multiplayer is a low-poly golf game for Android, and it is free on Google Play.</p><h2>What you can do</h2><ul><li>Play solo levels, or start a match with friends.</li><li>Team up as a duo, trio or squad.</li><li>Finish daily quests and earn coins.</li><li>Spend coins on new golfers and balls.</li><li>Win cups and climb the leaderboard.</li></ul><p>If you play it, leave a review on Google Play. It is the best way to support us, and we read what you write.</p><p><a href="/games/multiplayer-golf">See the game</a></p>'
  },
  {
    slug: 'devchazers-is-live', kind: 'news', date: '', title: 'Devchazers is now live', image: null,
    excerpt: 'Welcome to our new home. This is where new games and updates will appear first.',
    html: '<p>Welcome to our new home. Devchazers is a small independent studio that makes free mobile games.</p><p>This site is where new games and updates will appear first. Start with <a href="/games">our games</a>, and <a href="/contact">write to us</a> if you have an idea or find a problem.</p>'
  }
];

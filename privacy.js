/* CalPal: the About & privacy text, in one place. Used by about.html (the full page) and by the
   "Before you start" sheet in index.html on first launch, so the two can never drift apart.
   English only. Change PRIVACY_UPDATED when the text changes. */
const PRIVACY_UPDATED = 'December 2026';
const PRIVACY_HTML = `
<section>
  <h2><span class="n">1</span>Everything stays on your phone</h2>
  <p>CalPal keeps your meals, burned calories, weight, water, age, height and settings in your browser’s storage on this device. Nothing is sent anywhere.</p>
  <ul>
    <li>No account and no sign-in.</li>
    <li>No server of ours: there is no database that holds your data.</li>
    <li>No analytics, no tracking and no ads.</li>
    <li>No cookies.</li>
    <li>Nothing loads from other websites: fonts and icons are built in.</li>
  </ul>
</section>
<section>
  <h2><span class="n">2</span>Hosting</h2>
  <p>The app’s files are served by GitHub Pages. When you open or update CalPal, your phone downloads those files from GitHub, and GitHub may keep basic technical logs (such as your IP address) the way any website host does. That is covered by <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub’s privacy statement</a>. GitHub never sees what you log in CalPal.</p>
</section>
<section>
  <h2><span class="n">3</span>Exports</h2>
  <p>Share with Gemini, the .txt and .csv files, and Back up only leave your phone when you send or save them yourself.</p>
  <p>If you paste an export into an AI chat (Gemini or any other), that service receives it and its own privacy rules apply. Share only what you are happy to share.</p>
</section>
<section>
  <h2><span class="n">4</span>Your data</h2>
  <p>Because your data lives only on this phone, it can be lost:</p>
  <ul>
    <li>Clearing your browser’s website data (Safari, Chrome or another) erases it.</li>
    <li>Deleting CalPal from the Home Screen erases it.</li>
    <li>Use CalPal from its Home Screen icon: on iPhone, Safari may clear data of websites you haven’t opened for a while, and Android browsers can clear it when the phone is short on space.</li>
  </ul>
  <p>Use <b>Back up</b> in the menu now and then to save a file, and <b>Restore</b> to bring it back on this or another phone.</p>
  <div data-slot="delete"></div>
</section>
<section>
  <h2><span class="n">5</span>Not medical advice</h2>
  <p>CalPal is a simple log. Its numbers, colours and goals are estimates to help you notice patterns. They are not medical, nutritional or fitness advice. Talk to a doctor or a dietitian before big changes to how you eat or exercise, especially if you have a health condition.</p>
  <p class="muted-p">CalPal is provided as is, without warranty. See the LICENSE file in the project for the full terms.</p>
</section>`;

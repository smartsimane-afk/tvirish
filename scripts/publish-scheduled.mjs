// Publishes blog posts waiting in scheduled-posts/ once their date has arrived.
// Each post is a folder named YYYY-MM-DD-<slug> holding the post page, its images
// (same paths as on the site) and card.html, the snippet added to the blog page.
// Run daily by .github/workflows/publish-scheduled.yml. Uses Irish time for "today".
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'scheduled-posts';
const START = '<!-- POSTS:START -->';
const today = process.env.PUBLISH_DATE || new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Dublin' }).format(new Date());

const due = fs.existsSync(DIR)
  ? fs.readdirSync(DIR).filter((d) => /^\d{4}-\d{2}-\d{2}-blog-/.test(d) && d.slice(0, 10) <= today).sort()
  : [];

function copyTree(from, to) {
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(src, dst);
    else {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
    }
  }
}

let blog = fs.readFileSync('blog.html', 'utf8');
if (!blog.includes(START)) throw new Error(`blog.html is missing ${START}`);

for (const name of due) {
  const dir = path.join(DIR, name);
  const card = fs.readFileSync(path.join(dir, 'card.html'), 'utf8');
  fs.rmSync(path.join(dir, 'card.html'));
  copyTree(dir, '.');
  // Oldest first, each new card goes to the top, so the newest post ends up first.
  blog = blog.replace(START, START + card);
  fs.rmSync(dir, { recursive: true });
  console.log(`Published ${name}`);
}

fs.writeFileSync('blog.html', blog);
if (!due.length) console.log(`Nothing due on ${today}.`);

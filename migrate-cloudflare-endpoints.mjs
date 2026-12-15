import fs from "node:fs";
import path from "node:path";
const root = process.cwd();

function replaceText(file, from, to) {
  const target = path.join(root, file);
  let source = fs.readFileSync(target, "utf8");
  if (source.includes(to)) {
    console.log("ALREADY", file);
    return;
  }
  if (!source.includes(from)) throw new Error("Expected old or new text missing in " + file);
  source = source.replace(from, to);
  fs.writeFileSync(target, source);
  console.log("UPDATED", file);
}

function removeIfPresent(file, pattern, marker) {
  const target = path.join(root, file);
  let source = fs.readFileSync(target, "utf8");
  if (!source.includes(marker)) {
    console.log("ALREADY", file);
    return;
  }
  if (!pattern.test(source)) throw new Error("Expected key declaration missing in " + file);
  source = source.replace(pattern, "");
  fs.writeFileSync(target, source);
  console.log("UPDATED", file);
}

replaceText(
  "marketing-events.js",
  "https://lmzzcnbtzjqwnufmtdjh.supabase.co/functions/v1/marketing-events",
  "https://api.unhingednav.com/functions/v1/marketing-events"
);
removeIfPresent("marketing-events.js", /  const PUBLIC_ANON_KEY = "[^"]+";\r?\n/, "const PUBLIC_ANON_KEY");
replaceText(
  "marketing-events.js",
  'headers: { "Content-Type": "application/json", "apikey": PUBLIC_ANON_KEY, "Authorization": "Bearer " + PUBLIC_ANON_KEY },',
  'headers: { "Content-Type": "application/json" },'
);
replaceText(
  "index.html",
  "https://lmzzcnbtzjqwnufmtdjh.supabase.co/functions/v1/beta-signup",
  "https://api.unhingednav.com/functions/v1/beta-signup"
);
replaceText(
  path.join("account-deletion", "index.html"),
  "https://lmzzcnbtzjqwnufmtdjh.supabase.co/functions/v1/account-deletion-request",
  "https://api.unhingednav.com/api/account/deletion-request"
);
replaceText(
  path.join("privacy", "index.html"),
  "Completed trips upload to our Supabase-hosted backend; failed uploads remain queued on your phone.",
  "Completed trips upload to our Cloudflare-hosted backend (Workers and D1); failed uploads remain queued on your phone."
);
replaceText(
  path.join("privacy", "index.html"),
  "Supabase provides hosting/authentication; TomTom, Google Maps Platform where enabled, Mapbox, your Android speech service, Hume and, for optional number transcription, OpenAI process the data needed for their functions.",
  "Cloudflare provides backend hosting, database and edge compute; Better Auth handles app authentication. TomTom, Google Maps Platform where enabled, Mapbox, your Android speech service, Replicate and, for optional number transcription, OpenAI process the data needed for their functions."
);
replaceText(
  path.join("privacy", "index.html"),
  "Cloudflare provides backend hosting, database and edge compute; Better Auth handles app authentication. TomTom, Google Maps Platform where enabled, Mapbox, your Android speech service, Hume and, for optional number transcription, OpenAI process the data needed for their functions.",
  "Cloudflare provides backend hosting, database and edge compute; Better Auth handles app authentication. TomTom, Google Maps Platform where enabled, Mapbox, your Android speech service, Replicate and, for optional number transcription, OpenAI process the data needed for their functions."
);
replaceText(
  path.join("privacy", "index.html"),
  "Approved custom voices send navigation text to Hume through our server;",
  "Approved custom voices send navigation text to Replicate through our server;"
);
replaceText(
  path.join("privacy", "index.html"),
  '<li><a href="https://www.hume.ai/privacy-policy">Hume Privacy Policy</a></li>',
  '<li><a href="https://replicate.com/privacy">Replicate Privacy Policy</a></li>'
);
replaceText(
  path.join("privacy", "index.html"),
  '<li><a href="https://supabase.com/privacy">Supabase Privacy Policy</a></li>',
  '<li><a href="https://www.cloudflare.com/privacypolicy/">Cloudflare Privacy Policy</a></li>'
);

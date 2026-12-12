<?php
// Signs in and publishes for admin.html. Works on PHP 7.3 or newer. No database.
// Everything secret lives in private/, in .php files that print nothing if opened in a browser.
ini_set('display_errors', '0');
const PRIV = __DIR__ . '/private';
const DATA = __DIR__ . '/data/site-data.js';
const GUARD = "<?php exit; ?>\n";
const MAX_TRIES = 8;      // wrong passwords allowed per visitor...
const TRY_WINDOW = 900;   // ...every 15 minutes

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply($out, $status = 200) { http_response_code($status); echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); exit; }
function fail($message, $status = 400) { reply(['ok' => false, 'error' => $message], $status); }
set_exception_handler(function ($e) { error_log('West End Jazz: ' . $e->getMessage()); fail('Something went wrong on the website. Nothing was changed.', 500); });

// Writes to a temporary file first, so a failed save never leaves half a file.
function put($path, $text) {
  $tmp = $path . '.' . bin2hex(random_bytes(6)) . '.tmp';
  if (@file_put_contents($tmp, $text) !== strlen($text) || !@chmod($tmp, 0644) || !@rename($tmp, $path)) {
    @unlink($tmp);
    fail('The website can’t save files in its “' . basename(dirname($path)) . '” folder. Ask the web host to make that folder writable.', 500);
  }
  if (function_exists('opcache_invalidate')) @opcache_invalidate($path, true);
}
function secret($name) { $t = @file_get_contents(PRIV . "/$name.php"); return $t === false ? '' : trim(substr($t, strlen(GUARD))); }
function setup_code() {
  $f = PRIV . '/setup-code.php';
  $c = is_file($f) ? (include $f) : '';
  return is_string($c) && strlen($c) >= 12 ? $c : '';
}
function locked($name) {
  $h = @fopen(PRIV . "/$name.lock.php", 'c+');
  if (!$h || !flock($h, LOCK_EX)) fail('The website can’t save files in its “private” folder. Ask the web host to make that folder writable.', 500);
  return $h;
}
// Counts the try before checking it, so many tries at once can't slip past.
function count_try($clear = false) {
  $h = locked('tries');
  $all = json_decode(substr(stream_get_contents($h), strlen(GUARD)), true);
  $all = is_array($all) ? $all : [];
  $now = time();
  $who = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
  foreach ($all as $k => $times) {
    $all[$k] = array_values(array_filter((array) $times, function ($t) use ($now) { return $t > $now - TRY_WINDOW; }));
    if (!$all[$k]) unset($all[$k]);
  }
  $blocked = !$clear && count($all[$who] ?? []) >= MAX_TRIES;
  if ($clear) unset($all[$who]); elseif (!$blocked) $all[$who][] = $now;
  rewind($h); ftruncate($h, 0); fwrite($h, GUARD . json_encode((object) $all)); fclose($h);
  if ($blocked) fail('Too many tries. Please wait 15 minutes and try again.', 429);
}
function mark($hash) { return hash('sha256', $hash); }
function signed_in() { $h = secret('password'); return $h !== '' && hash_equals(mark($h), (string) ($_SESSION['wej'] ?? '')); }
function sign_in($hash) { session_regenerate_id(true); $_SESSION['wej'] = mark($hash); }
function new_password($p) {
  if (!is_string($p) || strlen($p) < 12) fail('Please choose a password with at least 12 characters.');
  if (strlen($p) > 72) fail('Please choose a password with no more than 72 characters.');
  $hash = password_hash($p, PASSWORD_BCRYPT);
  put(PRIV . '/password.php', GUARD . $hash);
  return $hash;
}
function current_updated() {
  $t = @file_get_contents(DATA);
  if ($t === false) return '';
  $d = json_decode(substr($t, (int) strpos($t, '{'), (int) strrpos($t, '}') - (int) strpos($t, '{') + 1));
  return is_object($d) && isset($d->updated) ? (string) $d->updated : '';
}

// Only this website's own pages can call this: other sites can't send the header or the sign-in cookie.
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ($_SERVER['HTTP_X_WEJ'] ?? '') !== '1') fail('Not allowed.', 403);
$host = strtolower($_SERVER['HTTP_HOST'] ?? '');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && strtolower((string) preg_replace('#^https?://#i', '', $origin)) !== $host) fail('Not allowed.', 403);
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['SERVER_PORT'] ?? '') === '443' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
if (!$https && !preg_match('/^(localhost|127\.0\.0\.1)(:\d+)?$/', $host)) fail('Please open this page with https:// at the start of the address.', 403);

$raw = file_get_contents('php://input', false, null, 0, 4000001);
if ($raw === false || strlen($raw) > 4000000) fail('That is too large to send.', 413);
$in = json_decode($raw);
if (!is_object($in)) fail('The website didn’t understand that.');

ini_set('session.use_strict_mode', '1');
session_name('wej_admin');
session_set_cookie_params(['lifetime' => 0, 'path' => rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/') . '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
session_start();

$action = $_GET['action'] ?? '';
$has = secret('password') !== '';

if ($action === 'status') reply(['ok' => true, 'setup' => !$has, 'ready' => $has || setup_code() !== '', 'in' => signed_in()]);

if ($action === 'setup') {
  if ($has) fail('A password has already been chosen.', 403);
  $code = setup_code();
  if ($code === '') fail('First add a setup code on the web host. The README explains how.', 403);
  count_try();
  if (!is_string($in->code ?? null) || !hash_equals($code, trim($in->code))) fail('That setup code isn’t right.', 401);
  sign_in(new_password($in->password ?? ''));
  count_try(true);
  reply(['ok' => true]);
}
if ($action === 'login') {
  count_try();
  $hash = secret('password');
  if ($hash === '' || !is_string($in->password ?? null) || !password_verify($in->password, $hash)) fail('That password isn’t right.', 401);
  sign_in($hash);
  count_try(true);
  reply(['ok' => true]);
}

if (!signed_in()) fail('Please sign in again.', 401);

if ($action === 'logout') { $_SESSION = []; session_destroy(); reply(['ok' => true]); }

if ($action === 'password') {
  count_try();
  if (!is_string($in->old ?? null) || !password_verify($in->old, secret('password'))) fail('Your current password isn’t right.', 403);
  sign_in(new_password($in->password ?? '')); // signs out every other computer
  count_try(true);
  reply(['ok' => true]);
}

// The editor has already shrunk photos to small JPEGs. The name comes from the contents, never from the visitor.
if ($action === 'photo') {
  $m = 'data:image/jpeg;base64,';
  $src = is_string($in->image ?? null) ? $in->image : '';
  $bytes = strpos($src, $m) === 0 ? base64_decode(substr($src, strlen($m)), true) : false;
  $size = $bytes ? @getimagesizefromstring($bytes) : false;
  if (!$size || $size[2] !== IMAGETYPE_JPEG || $size[0] > 4000 || $size[1] > 4000) fail('That photo couldn’t be read. Please try another one.');
  $name = 'images/photo-' . substr(hash('sha256', $bytes), 0, 20) . '.jpg';
  if (!is_file(__DIR__ . "/$name")) put(__DIR__ . "/$name", $bytes);
  reply(['ok' => true, 'image' => $name]);
}

if ($action === 'publish') {
  $d = $in->data ?? null;
  if (!is_object($d) || !is_object($d->contact ?? null)) fail('That isn’t a West End Jazz website file.');
  $out = new stdClass();
  $out->updated = '';
  $out->contact = $d->contact;
  $okay = function ($img) { return is_string($img) && ($img === '' || preg_match('#^(images/[\w.-]+|https://\S+)$#D', $img)); };
  if (isset($d->banner)) {
    if (!is_object($d->banner) || !$okay($d->banner->image ?? '')) fail('The banner photo hasn’t been uploaded. Please try again.');
    $out->banner = $d->banner;
  }
  foreach (['events', 'broadcasts', 'videos', 'photos'] as $k) {
    if (!is_array($d->$k ?? null) || count($d->$k) > 2000) fail('That isn’t a West End Jazz website file.');
    foreach ($d->$k as $item) {
      if (!is_object($item)) fail('That isn’t a West End Jazz website file.');
      if (!$okay($item->image ?? '')) fail('One of the photos hasn’t been uploaded. Please try again.');
    }
    $out->$k = $d->$k;
  }
  $out->featuredVideo = is_string($d->featuredVideo ?? null) ? $d->featuredVideo : '';

  $lock = locked('publish');
  if (empty($in->force) && current_updated() !== (string) ($in->base ?? '')) fail('The website was changed from another computer after you started.', 409);
  $now = explode(' ', microtime());
  $out->updated = gmdate('Y-m-d\TH:i:s', (int) $now[1]) . sprintf('.%03dZ', (int) ($now[0] * 1000));
  $json = json_encode($out, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
  if ($json === false) fail('Some of the text couldn’t be saved.');

  // Keep the last 30 versions. "Open a saved file" in the editor can bring one back.
  if (is_file(DATA)) {
    put(PRIV . '/backup-' . gmdate('Ymd-His') . '.php', GUARD . file_get_contents(DATA));
    $old = glob(PRIV . '/backup-*.php') ?: [];
    sort($old);
    foreach (array_slice($old, 0, -30) as $f) @unlink($f);
  }
  put(DATA, "window.SITE_DATA = $json;\n");
  fclose($lock);
  reply(['ok' => true, 'data' => $out]);
}
fail('Not allowed.', 404);

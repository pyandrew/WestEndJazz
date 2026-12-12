<!DOCTYPE html>
<html lang="en-CA">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Hosting check</title></head>
<body style="font:22px/1.5 sans-serif;max-width:32em;margin:3em auto;padding:0 1em">
<!-- Upload only this file to the web host and open it in a browser. Delete it afterwards.
     Keep "greater than" signs out of the PHP below, or a host without PHP could show the wrong answer. -->
<h1><?php echo version_compare(PHP_VERSION, '7.3.0', 'ge') ? 'Yes, this will work' : 'Almost'; ?></h1>
<p><?php echo version_compare(PHP_VERSION, '7.3.0', 'ge') ? 'This web host can run the admin panel with one-click publishing.' : 'This web host has PHP, but it needs version 7.3 or newer. Ask the hosting company to update it.'; ?></p>
<p><?php echo 'PHP version: ' . PHP_VERSION; ?></p>
<?php /* ?><h1>No, this web host doesn’t run PHP</h1><p>The editor still works, but each change means uploading one file by hand.</p><?php */ ?>
</body>
</html>

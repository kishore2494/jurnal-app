/* The "Get Daylog" buttons of the website, for the device in the visitor's hand. Nothing is sent anywhere.
   <a class="btn btn-sun" data-get href="…Google Play link…">Get it on Google Play</a>
   On an iPhone or iPad the button leads to iphone.html instead: Google Play has nothing for them. Everywhere else it stays as written. */
(function () {
  var ua = navigator.userAgent || '', apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1);   // an iPad calls itself a Mac
  if (!apple) return;
  var list = document.querySelectorAll('[data-get]');
  for (var i = 0; i < list.length; i++) { list[i].href = 'iphone.html'; list[i].textContent = /iPhone|iPod/.test(ua) ? 'Get it on your iPhone' : 'Get it on your iPad'; }
})();

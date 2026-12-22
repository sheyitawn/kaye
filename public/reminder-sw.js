/*
 * Kàyé's evening streak reminder, loaded into the service worker (workbox importScripts).
 * The app keeps a small note in Cache Storage (streak, last study day, reminder hour). Chrome on
 * Android wakes this now and then with periodic background sync; if it's evening and today has
 * no study yet, it sends one reminder. Browsers choose when to wake it, so timing is best effort.
 */
;(function (scope) {
  var CACHE = 'kaye-state'
  var KEY = 'kaye-reminder-state'

  function pad(n) {
    return (n < 10 ? '0' : '') + n
  }
  function dayKey(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
  }

  /** The reminder to send now, or null. */
  function reminderFor(state, now) {
    if (!state || !state.on) return null
    var today = dayKey(now)
    if (state.lastActive === today || state.notified === today) return null
    var hour = now.getHours()
    var from = typeof state.hour === 'number' ? state.hour : 19
    if (hour < from || hour >= 23) return null
    var yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
    if (state.streak > 0 && state.lastActive === dayKey(yesterday)) {
      return {
        title: 'Your ' + state.streak + '-day streak ends at midnight',
        body: state.freezes > 0 ? 'A freeze would cover today, but five minutes of review keeps it real.' : 'Five minutes of review keeps it alive.',
        url: '#/today',
      }
    }
    return { title: 'Your cards are waiting', body: 'A 5-minute session picks things back up.', url: '#/quick/5' }
  }

  scope.kayeReminder = { reminderFor: reminderFor, dayKey: dayKey }
  if (!scope.registration || typeof scope.addEventListener !== 'function') return

  function stateUrl() {
    return new URL(KEY, scope.registration.scope).href
  }

  function check() {
    return caches.open(CACHE).then(function (cache) {
      return cache.match(stateUrl()).then(function (res) {
        if (!res) return
        return res.json().then(function (state) {
          var now = new Date()
          var msg = reminderFor(state, now)
          if (!msg) return
          state.notified = dayKey(now)
          return Promise.all([
            scope.registration.showNotification(msg.title, {
              body: msg.body,
              tag: 'kaye-reminder',
              icon: 'pwa-192.png',
              data: { url: msg.url },
            }),
            cache.put(stateUrl(), new Response(JSON.stringify(state), { headers: { 'content-type': 'application/json' } })),
          ])
        })
      })
    })
  }

  scope.addEventListener('periodicsync', function (e) {
    if (e.tag === 'kaye-reminder') e.waitUntil(check())
  })

  scope.addEventListener('notificationclick', function (e) {
    e.notification.close()
    var url = new URL((e.notification.data && e.notification.data.url) || '', scope.registration.scope).href
    e.waitUntil(
      scope.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
        for (var i = 0; i < list.length; i++) {
          if ('focus' in list[i]) {
            if ('navigate' in list[i]) list[i].navigate(url)
            return list[i].focus()
          }
        }
        return scope.clients.openWindow(url)
      }),
    )
  })
})(typeof self !== 'undefined' ? self : globalThis)

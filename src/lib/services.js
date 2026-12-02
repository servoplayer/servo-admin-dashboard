import { emptyListOnNoSubscriptions, qs, request } from './api.js'

// One function per existing backend endpoint. URLs, verbs and payloads match
// what the dashboard already sent before the redesign.

export const authApi = {
  login: (email, password) => request('/admin/login', { method: 'POST', auth: false, body: { email, password } }),
  info: (opts) => request('/admin/info', opts),
  update: (body) => request('/admin/update', { method: 'PUT', body }),
}

export const devicesApi = {
  list: (page, opts) => request(`/user/get${qs({ page })}`, opts),
  searchByMac: (macAddress, opts) => request(`/user/search${qs({ macAddress })}`, opts),
  activate: (id, cost) =>
    request(`/dashboard/subscription/${id}`, { method: 'POST', body: { subscriptionType: 'yearly', cost } }),
  renew: (id, cost) =>
    request(`/dashboard/renewSubscription/${id}`, { method: 'PUT', body: { subscriptionType: 'yearly', cost } }),
  deactivate: (id) => request(`/dashboard/stopSubscription/${id}`, { method: 'PUT' }),
}

export const subscriptionsApi = {
  list: (page, opts) => request(`/subscription/getAll${qs({ page })}`, opts).then(emptyListOnNoSubscriptions),
  searchByMac: (macAddress, opts) =>
    request(`/subscription/searchByMac${qs({ macAddress })}`, opts).then(emptyListOnNoSubscriptions),
}

export const resellersApi = {
  // The original screen requested `?page=undefined` (no pagination UI); the
  // exact query is kept so the backend keeps returning the same result set.
  list: (opts) => request('/reseller/get?page=undefined', opts),
  create: (body) => request('/admin/createReseller', { method: 'POST', body }),
  update: (id, body) => request(`/reseller/update/${id}`, { method: 'PUT', body }),
  toggleBlock: (id) => request(`/admin/blockReseller/${id}`, { method: 'PUT' }),
  subscriptions: (id, page, opts) =>
    request(`/admin/resellerSubscriptions${qs({ page, id })}`, opts).then(emptyListOnNoSubscriptions),
}

// Audited credit changes and the distributor manager role. `idempotencyKey`
// makes a retried submission safe: the API applies it only once.
export const creditsApi = {
  recharge: (resellerId, amount, idempotencyKey, note) =>
    request('/admin/credits/recharge', { method: 'POST', body: { resellerId, amount, idempotencyKey, note: note || undefined } }),
  deduct: (resellerId, amount, idempotencyKey, note) =>
    request('/admin/credits/deduct', { method: 'POST', body: { resellerId, amount, idempotencyKey, note: note || undefined } }),
  transactions: (page, resellerId, opts) => request(`/admin/credits/transactions${qs({ page, resellerId })}`, opts),
  auditLog: (page, opts) => request(`/admin/auditLog${qs({ page })}`, opts),
  managers: (opts) => request('/admin/distributorManagers', opts),
  setManager: (resellerId, grant) => request(`/admin/distributorManager/${resellerId}`, { method: 'PUT', body: { grant } }),
}

// Read-only aggregates for the overview charts (dashboard-only endpoint).
export const statsApi = {
  overview: (opts) => request('/admin/stats', opts),
}

export const pricingApi = {
  getPrice: (opts) => request('/price/get', { auth: false, ...opts }),
  setPrice: (price) => request('/price/add', { method: 'POST', body: { price } }),
  getKeys: (opts) => request('/apiKey/get', opts),
  setKeys: (publishableKey, secretKey) =>
    request('/apiKey/add', { method: 'POST', body: { publishableKey, secretKey } }),
}

export const contentApi = {
  getFaqs: (opts) => request('/faq/get', { auth: false, ...opts }),
  addFaq: (question, answer) => request('/faq/add', { method: 'POST', body: { question, answer } }),
  updateFaq: (id, question, answer) => request(`/faq/update/${id}`, { method: 'PUT', body: { question, answer } }),
  deleteFaq: (id) => request(`/faq/delete/${id}`, { method: 'DELETE' }),
  getPage: (page, opts) => request(`/footerContent/get${qs({ page })}`, { auth: false, ...opts }),
  savePage: (page, content) => request('/footerContent/add', { method: 'POST', body: { content, page } }),
  getDemo: (opts) => request('/demo/get', { auth: false, ...opts }),
  setDemo: (url) => request('/demo/add', { method: 'POST', body: { url } }),
}

// Recent activity feed for the overview (GET /admin/activity, read-only).
export const activityApi = {
  recent: (limit = 12, opts) => request(`/admin/activity${qs({ limit })}`, opts),
}

// Activation codes (src/modules/provisioning on the API). The full code is
// only returned when it is generated or opened in the details view; lists get
// a masked code.
export const codesApi = {
  list: (params, opts) => request(`/admin/codes${qs(params)}`, opts),
  stats: (opts) => request('/admin/codes/stats', opts),
  details: (id, opts) => request(`/admin/codes/${id}`, opts),
  generate: (body) => request('/admin/codes', { method: 'POST', body }),
  revoke: (id) => request(`/admin/codes/${id}/revoke`, { method: 'POST', body: {} }),
  suspend: (id) => request(`/admin/codes/${id}/suspend`, { method: 'POST', body: {} }),
  reactivate: (id) => request(`/admin/codes/${id}/reactivate`, { method: 'POST', body: {} }),
  resetDevice: (id, userId) => request(`/admin/codes/${id}/resetDevice`, { method: 'POST', body: { userId } }),
  removeDevice: (id, userId) => request(`/admin/codes/${id}/removeDevice`, { method: 'POST', body: { userId } }),
  changePlaylist: (id, providerPlaylistId) => request(`/admin/codes/${id}/playlist`, { method: 'POST', body: { providerPlaylistId } }),
  transfer: (id, ownerId) => request(`/admin/codes/${id}/transfer`, { method: 'POST', body: { ownerId } }),
  update: (id, body) => request(`/admin/codes/${id}`, { method: 'PUT', body }),
}

// Protected provider playlists. Connection details are encrypted on the
// server; `reveal` is the only call that returns them (audited).
export const providerPlaylistsApi = {
  list: (params, opts) => request(`/admin/playlists${qs(params)}`, opts),
  usable: (opts) => request('/admin/playlists/usable', opts),
  create: (body) => request('/admin/playlists', { method: 'POST', body }),
  update: (id, body) => request(`/admin/playlists/${id}`, { method: 'PUT', body }),
  reveal: (id) => request(`/admin/playlists/${id}/secret`),
  assign: (id, resellerIds) => request(`/admin/playlists/${id}/assign`, { method: 'POST', body: { resellerIds } }),
}

// Reseller credit packages shown on the public website.
export const packagesApi = {
  list: (opts) => request('/admin/creditPackages', opts),
  create: (body) => request('/admin/creditPackages', { method: 'POST', body }),
  update: (id, body) => request(`/admin/creditPackages/${id}`, { method: 'PUT', body }),
  remove: (id) => request(`/admin/creditPackages/${id}`, { method: 'DELETE' }),
}

// Administrator accounts (Settings > Administrators).
export const adminsApi = {
  list: (opts) => request('/admin/admins', opts),
  create: (body) => request('/admin/register', { method: 'POST', body }),
  remove: (id) => request(`/admin/admins/${id}`, { method: 'DELETE' }),
}

// Telegram business notifications: configuration state (no secrets) and a test message.
export const telegramApi = {
  status: (opts) => request('/admin/telegram/status', opts),
  test: () => request('/admin/telegram/test', { method: 'POST', body: {} }),
}

// EasyKash cash payments (Fawry / Aman). Status never includes the keys.
export const easykashApi = {
  status: (opts) => request('/admin/payments/easykash/status', opts),
  list: (params, opts) => request(`/admin/payments${qs(params)}`, opts),
  retry: (id) => request(`/admin/payments/${id}/retry`, { method: 'POST', body: {} }),
  setPriceEgp: (priceEgp) => request('/price/add', { method: 'POST', body: { priceEgp } }),
}

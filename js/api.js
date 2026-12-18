/**
 * DAFIcare API Client
 * Menggunakan URL GAS yang dikonfigurasi langsung di js/config.js.
 */
(function (global) {
  'use strict';

  const CFG = global.DAFICARE_CONFIG || {};
  const TOKEN_KEY = CFG.STORAGE_TOKEN_KEY || 'daficare_auth_token_v1';
  const USER_KEY = CFG.STORAGE_USER_KEY || 'daficare_auth_user_v1';

  function getApiUrl() {
    return String(CFG.API_URL || '').trim();
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function setSession(token, user) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function getStoredUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  async function callApi(action, payload, options) {
    const opts = options || {};
    const url = getApiUrl();
    if (!url) {
      const err = new Error('URL Google Apps Script belum diisi di js/config.js.');
      err.code = 'NO_API_URL';
      throw err;
    }

    const body = {
      action: action,
      payload: payload || {}
    };
    const token = opts.token !== undefined ? opts.token : getToken();
    if (token && !opts.noAuth) {
      body.token = token;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow'
    });

    if (!response.ok) {
      throw new Error('HTTP Error ' + response.status);
    }

    const text = await response.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch (parseErr) {
      throw new Error('Respons server tidak valid. Pastikan Web App GAS di-deploy dengan akses "Anyone".');
    }

    if (!json || !json.ok) {
      const errObj = (json && json.error) || {};
      const err = new Error(errObj.message || 'Terjadi kesalahan pada server.');
      err.code = errObj.code || 'API_ERROR';
      if (err.code === 'UNAUTHORIZED' && opts.token === undefined) {
        clearSession();
      }
      throw err;
    }

    return json.data;
  }

  global.DAFIcareAPI = {
    getApiUrl: getApiUrl,
    getToken: getToken,
    setSession: setSession,
    clearSession: clearSession,
    getStoredUser: getStoredUser,
    call: callApi
  };
})(window);

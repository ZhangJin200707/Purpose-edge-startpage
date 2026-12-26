/* 起始页与计时后台之间的小桥。只响应被起始页嵌入的 iframe 发来的查询。 */
(() => {
  'use strict';
  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || !event.data || typeof event.data !== 'object') return;
    const message = event.data;
    if (message.type === 'purpose-usage-ping') {
      window.parent.postMessage({ type: 'purpose-usage-pong' }, '*');
      return;
    }
    if (message.type !== 'purpose-usage-get') return;
    const id = message.id;
    try {
      chrome.runtime.sendMessage({ type: 'purpose-usage-get' }, (response) => {
        const runtimeError = chrome.runtime.lastError;
        window.parent.postMessage({
          type: 'purpose-usage-response',
          id,
          ok: !runtimeError && !!response && response.ok === true,
          result: response && response.result,
          error: runtimeError ? runtimeError.message : (response && response.error) || (response && response.ok === true ? '' : '计时后台没有响应')
        }, '*');
      });
    } catch (error) {
      window.parent.postMessage({
        type: 'purpose-usage-response',
        id,
        ok: false,
        error: String((error && error.message) || error)
      }, '*');
    }
  });
})();

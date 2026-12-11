/* MIRANA · платформенный адаптер.
 *
 * Задача: мини-приложение написано под Telegram (window.Telegram.WebApp).
 * В MAX объект называется window.WebApp и часть полей отличается. Чтобы не
 * переписывать 1900 строк интерфейса, при запуске внутри MAX подставляем
 * совместимую «прослойку»: код продолжает обращаться к Telegram.WebApp,
 * но данные и действия уходят в MAX.
 *
 * Подключать ПЕРЕД основным скриптом страницы.
 */
(function () {
  var max = window.WebApp;

  function looksLikeMax() {
    return !!(max && typeof max.initData === 'string' && (max.initDataUnsafe || max.initData));
  }

  if (!looksLikeMax()) {
    window.MIRANA_PLATFORM = 'telegram';
    return;
  }
  window.MIRANA_PLATFORM = 'max';

  var unsafe = max.initDataUnsafe || {};
  var noop = function () {};

  function safe(fn) {
    try { return fn(); } catch (e) { return undefined; }
  }

  var backButton = {
    isVisible: false,
    show: function () { backButton.isVisible = true; safe(function () { max.BackButton.show(); }); },
    hide: function () { backButton.isVisible = false; safe(function () { max.BackButton.hide(); }); },
    onClick: function (cb) { safe(function () { max.BackButton.onClick(cb); }); },
    offClick: function (cb) { safe(function () { max.BackButton.offClick(cb); }); }
  };

  function mainButtonStub() {
    return {
      isVisible: false, isActive: true, text: '',
      setText: function (t) { this.text = t; return this; },
      show: function () { this.isVisible = true; return this; },
      hide: function () { this.isVisible = false; return this; },
      enable: function () { this.isActive = true; return this; },
      disable: function () { this.isActive = false; return this; },
      onClick: noop, offClick: noop, setParams: noop
    };
  }

  var shim = {
    // данные, которые читает приложение
    initData: max.initData || '',
    initDataUnsafe: unsafe,
    platform: 'max',
    version: max.version || '',
    colorScheme: 'dark',
    themeParams: {},
    isExpanded: true,
    viewportHeight: window.innerHeight,
    viewportStableHeight: window.innerHeight,

    // жизненный цикл
    ready: function () { safe(function () { max.ready && max.ready(); }); },
    expand: noop,
    close: function () { safe(function () { max.close && max.close(); }); },
    enableClosingConfirmation: function () { safe(function () { max.enableClosingConfirmation(); }); },
    disableClosingConfirmation: function () { safe(function () { max.disableClosingConfirmation(); }); },
    disableVerticalSwipes: noop,
    setHeaderColor: noop,
    setBackgroundColor: noop,
    onEvent: noop,
    offEvent: noop,
    sendData: noop,

    // ссылки: в MAX открываются во внешнем браузере или как диплинк
    openLink: function (url) {
      var done = safe(function () { max.openLink(url); return true; });
      if (!done) window.open(url, '_blank');
    },
    openTelegramLink: function (url) { shim.openLink(url); },
    openMaxLink: function (url) {
      var done = safe(function () { (max.openMaxLink || max.openLink)(url); return true; });
      if (!done) shim.openLink(url);
    },

    // диалоги: у MAX нет telegram-модалок, берём браузерные
    showAlert: function (message, cb) { window.alert(message); if (cb) cb(); },
    showConfirm: function (message, cb) { if (cb) cb(window.confirm(message)); },
    showPopup: function (params, cb) { if (cb) cb(window.confirm(params && params.message || '')); },

    // тактильная обратная связь
    HapticFeedback: {
      impactOccurred: noop,
      notificationOccurred: noop,
      selectionChanged: noop
    },

    BackButton: backButton,
    MainButton: mainButtonStub(),
    SecondaryButton: mainButtonStub(),

    // подписка на события платформы
    onTelegramEvent: noop
  };

  window.Telegram = window.Telegram || {};
  window.Telegram.WebApp = shim;

  // Удобная точка входа для нового кода: window.MIRANA.initData, .user, .openLink()
  window.MIRANA = {
    platform: 'max',
    initData: shim.initData,
    user: (unsafe && unsafe.user) || null,
    startParam: (unsafe && unsafe.start_param) || '',
    openLink: shim.openLink,
    close: shim.close
  };
})();

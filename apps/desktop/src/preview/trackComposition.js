(() => {
  const finish = () => {
    globalThis.__platyPreviewComposition?.resolve();
    delete globalThis.__platyPreviewComposition;
  };
  document.addEventListener(
    "compositionstart",
    () => {
      finish();
      globalThis.__platyPreviewComposition = Promise.withResolvers();
    },
    true,
  );
  document.addEventListener("compositionend", finish, true);
  document.addEventListener("blur", finish, true);
})();

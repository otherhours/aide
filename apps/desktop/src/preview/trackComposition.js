(() => {
  const finish = () => {
    globalThis.__aidePreviewComposition?.resolve();
    delete globalThis.__aidePreviewComposition;
  };
  document.addEventListener(
    "compositionstart",
    () => {
      finish();
      globalThis.__aidePreviewComposition = Promise.withResolvers();
    },
    true,
  );
  document.addEventListener("compositionend", finish, true);
  document.addEventListener("blur", finish, true);
})();

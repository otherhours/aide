(() => {
  const finish = () => {
    globalThis.__diffyPreviewComposition?.resolve();
    delete globalThis.__diffyPreviewComposition;
  };
  document.addEventListener(
    "compositionstart",
    () => {
      finish();
      globalThis.__diffyPreviewComposition = Promise.withResolvers();
    },
    true,
  );
  document.addEventListener("compositionend", finish, true);
  document.addEventListener("blur", finish, true);
})();

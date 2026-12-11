export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* Older browsers and denied clipboard permission use selection. */
  }
  const previous = document.activeElement;
  const el = document.createElement("textarea");
  el.value = text;
  el.style.cssText = "position:fixed;top:0;left:-9999px";
  document.body.append(el);
  try {
    el.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    el.remove();
    if (previous instanceof HTMLElement) previous.focus();
  }
}

import { isNative } from './native';

export function download(name: string, text: string, type = 'text/plain') {
  if (isNative()) { void share(name, text); return; }
  const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** An Android app has no downloads of its own, so the file is offered to the share sheet to save or send. */
async function share(name: string, text: string) {
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  // Closing the share sheet without choosing is reported as an error.
  await Share.share({ title: name, files: [uri] }).catch(() => {});
}

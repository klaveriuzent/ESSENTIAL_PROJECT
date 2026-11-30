// Pretend upload for the docs (there is no server here): progress over ~1.5 s, then success.
// Files with "fail" in their name fail, so you can see the error state.
// In a real app, pass action="/api/upload" instead, or call your API inside customRequest.
export function fakeRequest({ file, onProgress, onSuccess, onError }) {
  let percent = 0;
  const timer = setInterval(() => {
    percent += 20;
    onProgress({ percent });
    if (percent >= 100) {
      clearInterval(timer);
      if (/fail/i.test(file.name)) onError(new Error('Server rejected the file'));
      else onSuccess({ url: URL.createObjectURL(file) });
    }
  }, 300);
  return { abort: () => clearInterval(timer) };
}

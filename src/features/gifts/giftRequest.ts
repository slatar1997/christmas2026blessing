let queue = Promise.resolve();

export function giftRequest(url: string, init: RequestInit) {
  const post = () => fetch(url, init);
  const send = async () => {
    const response = await post();
    return response.status === 428 ? post() : response;
  };
  const request = queue.then(async () => navigator.locks ? await navigator.locks.request("christmas-gift-owner", send) : await send());
  queue = request.then(() => {}, () => {});
  return request;
}

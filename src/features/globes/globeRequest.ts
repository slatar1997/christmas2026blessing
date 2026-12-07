let queue = Promise.resolve();

export function globeWrite(body: unknown) {
  const post = () => fetch("/api/globes", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const send = async () => {
    const first = await post();
    return first.status === 428 ? post() : first;
  };
  const operation = queue.then(async () => navigator.locks ? await navigator.locks.request("christmas-globe-owner", send) : await send());
  queue = operation.then(() => {}, () => {});
  return operation;
}

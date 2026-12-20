import React, { useEffect, useRef, useState } from "react";

export function Avatar({ name, url }: { name: string; url: string }) {
  const [broken, setBroken] = useState("");
  const initials = (name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase();
  return url && url !== broken ? (
    <img
      className="atlasAvatar"
      src={url}
      referrerPolicy="no-referrer"
      alt=""
      onError={() => setBroken(url)}
    />
  ) : (
    <b className="atlasAvatar">{initials || "Me"}</b>
  );
}

async function prepare(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw Error();
  const image = await createImageBitmap(file);
  try {
    const size = Math.min(image.width, image.height);
    if (!size) throw Error();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(size, 512);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error();
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      image,
      (image.width - size) / 2,
      (image.height - size) / 2,
      size,
      size,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(Error())),
        "image/jpeg",
        0.9,
      ),
    );
    return new File([blob], "avatar.jpg", { type: "image/jpeg" });
  } finally {
    image.close();
  }
}
type Props = {
  name: string;
  url: string;
  onSaved: (url: string) => void;
  account: {
    changePhoto: (f: File | null) => Promise<string>;
    canResetPhoto: boolean;
    googlePhoto?: string;
  };
};
export function PhotoEditor({ name, url, onSaved, account }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const object = URL.createObjectURL(file);
    setPreview(object);
    return () => URL.revokeObjectURL(object);
  }, [file]);
  async function select(source: File) {
    setBusy(true);
    setMessage("");
    setFile(null);
    try {
      setFile(await prepare(source));
    } catch {
      setMessage("Choose a readable JPG, PNG or WebP image up to 10 MB.");
    } finally {
      setBusy(false);
    }
  }
  async function save(next: File | null) {
    setBusy(true);
    setMessage("Updating photo…");
    try {
      const updated = await account.changePhoto(next);
      onSaved(updated);
      setFile(null);
      setMessage("Photo updated.");
    } catch {
      setMessage(
        "Couldn’t update the photo. Check your connection and sign-in, then retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="atlasPhotoEditor">
      <Avatar name={name} url={preview || url} />
      <div>
        <input
          ref={input}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp"
          aria-label="Select a profile photo"
          onChange={(e) => {
            const selected = e.target.files?.[0];
            e.target.value = "";
            if (selected) select(selected);
          }}
        />
        <div className="atlasPhotoActions">
          {file && (
            <button
              type="button"
              disabled={busy}
              className="primary"
              onClick={() => save(file)}
            >
              Save photo
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            {file ? "Choose another" : url ? "Change photo" : "Upload photo"}
          </button>
          {file ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setFile(null);
                setMessage("");
              }}
            >
              Cancel
            </button>
          ) : (
            account.canResetPhoto && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      account.googlePhoto
                        ? "Replace your current ScholarAtlas photo with your Google picture?"
                        : "Remove your ScholarAtlas photo?",
                    )
                  )
                    save(null);
                }}
              >
                {account.googlePhoto ? "Use Google photo" : "Remove photo"}
              </button>
            )
          )}
        </div>
        <small role="status">
          {message ||
            (file
              ? "Preview only. Select Save photo to apply."
              : "JPG, PNG or WebP · Up to 10 MB. Photos save separately to your ScholarAtlas account.")}
        </small>
      </div>
    </div>
  );
}

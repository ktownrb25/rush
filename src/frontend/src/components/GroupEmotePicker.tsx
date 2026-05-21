import { loadConfig } from "@caffeineai/core-infrastructure";
import { StorageClient } from "@caffeineai/object-storage";
import { HttpAgent } from "@icp-sdk/core/agent";
import { useState } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useDeleteGroupEmote,
  useGetGroupEmotes,
  useUploadGroupEmote,
} from "../hooks/useQueries";

interface GroupEmotePickerProps {
  groupId: string;
  isAdmin: boolean;
  onEmoteSelect: (code: string) => void;
}

export function GroupEmotePicker({
  groupId,
  isAdmin,
  onEmoteSelect,
}: GroupEmotePickerProps) {
  const { identity } = useInternetIdentity();
  const { data: emotes = [] } = useGetGroupEmotes(groupId);
  const uploadEmote = useUploadGroupEmote();
  const deleteEmote = useDeleteGroupEmote();

  const [uploadName, setUploadName] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setUploadFile(file);
    if (file) {
      setPreview(URL.createObjectURL(file));
    } else {
      setPreview(null);
    }
  }

  async function handleUpload() {
    if (!uploadFile || !uploadName.trim() || !identity) return;
    setUploading(true);
    try {
      const config = await loadConfig();
      const agent = new HttpAgent({ identity, host: config.backend_host });
      const storageClient = new StorageClient(
        config.bucket_name,
        config.storage_gateway_url,
        config.backend_canister_id,
        config.project_id,
        agent,
      );
      const bytes = new Uint8Array(await uploadFile.arrayBuffer());
      const { hash: storageId } = await storageClient.putFile(bytes, () => {});
      uploadEmote.mutate(
        { groupId, name: uploadName.trim(), storageId },
        {
          onSuccess: () => {
            setUploadName("");
            setUploadFile(null);
            setPreview(null);
          },
        },
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4"
      data-ocid="group_emote_picker.card"
    >
      <h3 className="mb-3 text-sm font-bold uppercase tracking-widest text-[#FF6B00]">
        Group Emotes
      </h3>

      {/* Emote Grid */}
      {emotes.length === 0 ? (
        <p
          className="py-4 text-center text-xs text-white/40"
          data-ocid="group_emote_picker.empty_state"
        >
          No custom emotes yet
        </p>
      ) : (
        <div
          className="grid grid-cols-6 gap-2"
          data-ocid="group_emote_picker.list"
        >
          {emotes.map((emote, idx) => (
            <div
              key={emote.id}
              className="relative group"
              data-ocid={`group_emote_picker.item.${idx + 1}`}
            >
              <button
                type="button"
                title={emote.name}
                onClick={() => onEmoteSelect(`:${emote.name}:`)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 transition-colors duration-150 hover:border-[#FF6B00]/60 hover:bg-[#FF6B00]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]"
                data-ocid={`group_emote_picker.button.${idx + 1}`}
              >
                {emote.storageId ? (
                  <img
                    src={`/api/storage/${emote.storageId}`}
                    alt={emote.name}
                    className="h-8 w-8 rounded object-contain"
                  />
                ) : (
                  <span className="text-xs font-bold uppercase text-white/60">
                    {emote.name.charAt(0)}
                  </span>
                )}
              </button>

              {isAdmin && (
                <button
                  type="button"
                  aria-label={`Delete emote ${emote.name}`}
                  onClick={() =>
                    deleteEmote.mutate({ groupId, emoteId: emote.id })
                  }
                  className="absolute -right-1 -top-1 hidden h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] text-white transition-all group-hover:flex focus-visible:flex"
                  data-ocid={`group_emote_picker.delete_button.${idx + 1}`}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Admin Upload Form */}
      {isAdmin && (
        <div
          className="mt-4 space-y-2 border-t border-white/10 pt-4"
          data-ocid="group_emote_picker.upload_form"
        >
          <p className="text-xs font-semibold text-white/60">Add Emote</p>
          <input
            type="text"
            placeholder="Emote name (no spaces)"
            value={uploadName}
            onChange={(e) => setUploadName(e.target.value.replace(/\s/g, ""))}
            className="w-full rounded-md border border-white/20 bg-white/5 px-3 py-1.5 text-xs text-white placeholder-white/30 focus:border-[#FF6B00] focus:outline-none"
            data-ocid="group_emote_picker.input"
          />
          <input
            type="file"
            accept=".png,.gif"
            onChange={handleFileChange}
            className="w-full text-xs text-white/50 file:mr-2 file:rounded file:border-0 file:bg-[#FF6B00]/20 file:px-2 file:py-1 file:text-xs file:text-[#FF6B00]"
            data-ocid="group_emote_picker.upload_button"
          />
          {preview && (
            <img
              src={preview}
              alt="Preview"
              className="h-12 w-12 rounded-lg border border-white/20 object-contain"
            />
          )}
          <button
            type="button"
            disabled={!uploadFile || !uploadName.trim() || uploading}
            onClick={handleUpload}
            className="w-full rounded-md bg-[#FF6B00] py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            data-ocid="group_emote_picker.submit_button"
          >
            {uploading ? "Uploading…" : "Confirm"}
          </button>
        </div>
      )}
    </div>
  );
}

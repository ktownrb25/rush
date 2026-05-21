import { loadConfig } from "@caffeineai/core-infrastructure";
import { StorageClient } from "@caffeineai/object-storage";
import type { Principal } from "@dfinity/principal";
import { HttpAgent } from "@icp-sdk/core/agent";
import { useState } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAssignGroupBadge,
  useDeleteGroupBadge,
  useGetGroupBadges,
  useUploadGroupBadge,
} from "../hooks/useQueries";

interface GroupBadgeManagerProps {
  groupId: string;
  isAdmin: boolean;
  callerPrincipal: Principal | null;
  members: Array<{ principal: Principal; username: string }>;
}

export function GroupBadgeManager({
  groupId,
  isAdmin,
  callerPrincipal,
  members,
}: GroupBadgeManagerProps) {
  const { identity } = useInternetIdentity();
  const { data: badges = [] } = useGetGroupBadges(groupId);
  const uploadBadge = useUploadGroupBadge();
  const deleteBadge = useDeleteGroupBadge();
  const assignBadge = useAssignGroupBadge();

  const [uploadName, setUploadName] = useState("");
  const [uploadDescription, setUploadDescription] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [assigningBadgeId, setAssigningBadgeId] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setUploadFile(file);
    setPreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleUploadBadge() {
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
      uploadBadge.mutate(
        {
          groupId,
          name: uploadName.trim(),
          description: uploadDescription.trim(),
          storageId,
        },
        {
          onSuccess: () => {
            setUploadName("");
            setUploadDescription("");
            setUploadFile(null);
            setPreview(null);
          },
        },
      );
    } finally {
      setUploading(false);
    }
  }

  function isAssignedToMe(assignedTo: Principal[]): boolean {
    if (!callerPrincipal) return false;
    return assignedTo.some((p) => p.toText() === callerPrincipal.toText());
  }

  // ── Viewer view ────────────────────────────────────────────────────────────
  if (!isAdmin) {
    const earnedBadges = badges.filter((b) => isAssignedToMe(b.assignedTo));
    return (
      <div
        className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4"
        data-ocid="group_badge_manager.card"
      >
        <h3 className="mb-3 text-sm font-bold uppercase tracking-widest text-[#FF6B00]">
          Your Badges
        </h3>
        {earnedBadges.length === 0 ? (
          <p
            className="py-4 text-center text-xs text-white/40"
            data-ocid="group_badge_manager.empty_state"
          >
            No badges earned yet
          </p>
        ) : (
          <div
            className="flex flex-wrap gap-3"
            data-ocid="group_badge_manager.list"
          >
            {earnedBadges.map((badge, idx) => (
              <div
                key={badge.id}
                title={badge.description}
                className="flex flex-col items-center gap-1"
                data-ocid={`group_badge_manager.item.${idx + 1}`}
              >
                {badge.storageId ? (
                  <img
                    src={`/api/storage/${badge.storageId}`}
                    alt={badge.name}
                    className="h-12 w-12 rounded-full border-2 border-[#FF6B00]/50 object-contain"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#FF6B00]/50 bg-[#FF6B00]/10 text-lg font-bold text-[#FF6B00]">
                    {badge.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="max-w-[56px] truncate text-center text-[10px] text-white/70">
                  {badge.name}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── Admin view ─────────────────────────────────────────────────────────────
  return (
    <div
      className="space-y-6 rounded-xl border border-white/10 bg-[#1a1a1a] p-4"
      data-ocid="group_badge_manager.card"
    >
      <h3 className="text-sm font-bold uppercase tracking-widest text-[#FF6B00]">
        Badge Manager
      </h3>

      {/* Upload Form */}
      <div
        className="space-y-2 border-b border-white/10 pb-4"
        data-ocid="group_badge_manager.upload_form"
      >
        <p className="text-xs font-semibold text-white/60">Create Badge</p>
        <input
          type="text"
          placeholder="Badge name"
          value={uploadName}
          onChange={(e) => setUploadName(e.target.value)}
          className="w-full rounded-md border border-white/20 bg-white/5 px-3 py-1.5 text-xs text-white placeholder-white/30 focus:border-[#FF6B00] focus:outline-none"
          data-ocid="group_badge_manager.input"
        />
        <input
          type="text"
          placeholder="Description (optional)"
          value={uploadDescription}
          onChange={(e) => setUploadDescription(e.target.value)}
          className="w-full rounded-md border border-white/20 bg-white/5 px-3 py-1.5 text-xs text-white placeholder-white/30 focus:border-[#FF6B00] focus:outline-none"
          data-ocid="group_badge_manager.description_input"
        />
        <input
          type="file"
          accept=".png,.gif"
          onChange={handleFileChange}
          className="w-full text-xs text-white/50 file:mr-2 file:rounded file:border-0 file:bg-[#FF6B00]/20 file:px-2 file:py-1 file:text-xs file:text-[#FF6B00]"
          data-ocid="group_badge_manager.upload_button"
        />
        {preview && (
          <img
            src={preview}
            alt="Preview"
            className="h-14 w-14 rounded-lg border border-white/20 object-contain"
          />
        )}
        <button
          type="button"
          disabled={!uploadFile || !uploadName.trim() || uploading}
          onClick={handleUploadBadge}
          className="w-full rounded-md bg-[#FF6B00] py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          data-ocid="group_badge_manager.submit_button"
        >
          {uploading ? "Uploading…" : "Confirm"}
        </button>
      </div>

      {/* Badge List */}
      {badges.length === 0 ? (
        <p
          className="py-2 text-center text-xs text-white/40"
          data-ocid="group_badge_manager.empty_state"
        >
          No badges created yet
        </p>
      ) : (
        <div className="space-y-3" data-ocid="group_badge_manager.list">
          {badges.map((badge, idx) => (
            <div
              key={badge.id}
              className="rounded-lg border border-white/10 bg-white/5 p-3"
              data-ocid={`group_badge_manager.item.${idx + 1}`}
            >
              <div className="flex items-center gap-3">
                {badge.storageId ? (
                  <img
                    src={`/api/storage/${badge.storageId}`}
                    alt={badge.name}
                    className="h-10 w-10 flex-shrink-0 rounded-full border border-[#FF6B00]/40 object-contain"
                  />
                ) : (
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-[#FF6B00]/40 bg-[#FF6B00]/10 text-base font-bold text-[#FF6B00]">
                    {badge.name.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {badge.name}
                  </p>
                  {badge.description && (
                    <p className="truncate text-xs text-white/50">
                      {badge.description}
                    </p>
                  )}
                  <p className="mt-0.5 text-[10px] text-white/30">
                    {badge.assignedTo.length} assigned
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <button
                    type="button"
                    aria-label={`Delete badge ${badge.name}`}
                    onClick={() =>
                      deleteBadge.mutate({ groupId, badgeId: badge.id })
                    }
                    className="rounded bg-red-600/20 px-2 py-0.5 text-[10px] font-bold text-red-400 hover:bg-red-600/40"
                    data-ocid={`group_badge_manager.delete_button.${idx + 1}`}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAssigningBadgeId(
                        assigningBadgeId === badge.id ? null : badge.id,
                      )
                    }
                    className={`rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                      assigningBadgeId === badge.id
                        ? "bg-[#FF6B00] text-white"
                        : "bg-[#FF6B00]/20 text-[#FF6B00] hover:bg-[#FF6B00]/40"
                    }`}
                    data-ocid={`group_badge_manager.assign_button.${idx + 1}`}
                  >
                    {assigningBadgeId === badge.id ? "Close" : "Assign"}
                  </button>
                </div>
              </div>

              {/* Inline member assignment list */}
              {assigningBadgeId === badge.id && (
                <div
                  className="mt-3 space-y-1 border-t border-white/10 pt-3"
                  data-ocid={`group_badge_manager.member_list.${idx + 1}`}
                >
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-white/40">
                    Assign to member
                  </p>
                  {members.length === 0 ? (
                    <p className="text-xs text-white/30">No members found</p>
                  ) : (
                    members.map((member) => {
                      const alreadyAssigned = badge.assignedTo.some(
                        (p) => p.toText() === member.principal.toText(),
                      );
                      return (
                        <div
                          key={member.principal.toText()}
                          className="flex items-center justify-between rounded px-2 py-1.5 hover:bg-white/5"
                        >
                          <span className="text-xs text-white/80">
                            {member.username}
                          </span>
                          <button
                            type="button"
                            disabled={alreadyAssigned}
                            onClick={() =>
                              assignBadge.mutate({
                                groupId,
                                badgeId: badge.id,
                                memberPrincipal: member.principal,
                              })
                            }
                            className="rounded bg-[#FF6B00]/20 px-2 py-0.5 text-[10px] font-bold text-[#FF6B00] hover:bg-[#FF6B00]/40 disabled:cursor-not-allowed disabled:opacity-40"
                            data-ocid={`group_badge_manager.member_assign_button.${idx + 1}`}
                          >
                            {alreadyAssigned ? "Assigned" : "Assign"}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

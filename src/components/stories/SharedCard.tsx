import Avatar from "@/components/Avatar";
import type { StoryDTO } from "@/lib/stories";

/** La publicación compartida, dentro de una historia. */
export default function SharedCard({
  shared,
}: {
  shared: NonNullable<StoryDTO["shared"]>;
}) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-neutral-700 to-neutral-950 px-6 pb-28 pt-24">
      <div className="max-h-full w-full overflow-hidden rounded-2xl bg-surface text-foreground shadow-xl">
        <div className="flex items-center gap-3 px-4 py-3">
          <Avatar name={shared.name} src={shared.avatarUrl} size="sm" />
          <span className="min-w-0 truncate text-sm font-semibold">
            {shared.name}
          </span>
        </div>
        {shared.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={shared.imageUrl}
            alt=""
            className="max-h-[42vh] w-full bg-black/5 object-contain"
          />
        )}
        {shared.message && (
          <p
            className={`whitespace-pre-line px-4 py-3 text-sm leading-relaxed [overflow-wrap:anywhere] ${
              shared.imageUrl ? "line-clamp-3" : "line-clamp-[12]"
            }`}
          >
            {shared.message}
          </p>
        )}
      </div>
    </div>
  );
}

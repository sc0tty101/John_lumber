import Image from "next/image";

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <Image
        src="/icons/icon.svg"
        alt=""
        width={size}
        height={size}
        className="pixel-steps"
      />
      <span className="pixel-font text-[11px] sm:text-xs text-ink">
        JOHN
        <br />
        LUMBER
      </span>
    </div>
  );
}

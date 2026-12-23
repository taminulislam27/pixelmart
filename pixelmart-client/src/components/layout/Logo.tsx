import Link from "next/link";
import Image from "next/image";

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="PixelMart home">
      <Image src="/logo.svg" alt="" width={36} height={36} priority />
      <span className="font-display text-xl font-semibold tracking-tight text-ink">
        PixelMart
      </span>
    </Link>
  );
}

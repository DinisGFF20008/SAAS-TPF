import Image from "next/image";
import clsx from "clsx";

export function Logo({
  className,
  height = 40,
}: {
  className?: string;
  height?: number;
}) {
  return (
    <Image
      src="/logo-tpf.svg"
      alt="TPF Groupe"
      width={height * 4}
      height={height}
      className={clsx("w-auto object-contain", className)}
      style={{ height }}
      priority
    />
  );
}

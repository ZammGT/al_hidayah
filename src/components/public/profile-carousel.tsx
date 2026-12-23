'use client';

import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';

const photos = [
  { src: '/profile/profile1.jpeg', alt: 'Aktivitas pembelajaran santri TPQ Alhidayah' },
  { src: '/profile/profile2.jpeg', alt: 'Kegiatan bersama TPQ Alhidayah' },
  { src: '/profile/profile3.jpeg', alt: 'Suasana belajar mengaji TPQ Alhidayah' },
  { src: '/profile/profile4.jpeg', alt: 'Kegiatan santri TPQ Alhidayah' },
];

export function ProfileCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const move = (direction: number) => {
    setActiveIndex((current) => (current + direction + photos.length) % photos.length);
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const distance = touchStartX.current - event.changedTouches[0].clientX;
    if (Math.abs(distance) > 45) move(distance > 0 ? 1 : -1);
    touchStartX.current = null;
  };

  return (
    <div
      className="relative overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-[0_24px_70px_-35px_rgba(6,95,70,0.35)]"
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0].clientX;
      }}
      onTouchEnd={handleTouchEnd}
      aria-roledescription="carousel"
      aria-label="Galeri kegiatan TPQ Alhidayah"
    >
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {photos.map((photo, index) => (
          <div
            key={photo.src}
            className="relative aspect-[16/10] min-w-full bg-emerald-soft sm:aspect-[16/9]"
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} dari ${photos.length}`}
            aria-hidden={activeIndex !== index}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(max-width: 768px) 100vw, 760px"
              className="object-cover"
              priority={index === 0}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-emerald-deep/25 via-transparent to-transparent" />
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => move(-1)}
        className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-white/95 text-emerald-deep shadow-lg transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-main sm:left-5"
        aria-label="Foto sebelumnya"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => move(1)}
        className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-white/95 text-emerald-deep shadow-lg transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-main sm:right-5"
        aria-label="Foto berikutnya"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/50 bg-emerald-deep/65 px-3 py-2 backdrop-blur-sm">
        {photos.map((photo, index) => (
          <button
            key={photo.src}
            type="button"
            onClick={() => setActiveIndex(index)}
            className={`h-2 rounded-full transition-all ${activeIndex === index ? 'w-7 bg-white' : 'w-2 bg-white/55 hover:bg-white/80'}`}
            aria-label={`Tampilkan foto ${index + 1}`}
            aria-current={activeIndex === index}
          />
        ))}
      </div>
    </div>
  );
}

import { APP_TAGLINE } from '@/lib/constants';

export function DemoFooter() {
  return (
    <footer className="mt-8 border-t border-[#F3D9E5] pt-4 pb-20 lg:pb-6 text-center text-xs text-[#6B7280]">
      <p className="text-[11px] text-gray-400">
        MOM&rsquo;S CONNECT &bull; {APP_TAGLINE}
      </p>
    </footer>
  );
}

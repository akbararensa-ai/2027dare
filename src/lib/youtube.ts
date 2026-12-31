const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

export interface ParsedYouTubeLink {
  videoId: string;
  normalizedUrl: string;
  thumbnailUrl: string;
}

export function parseYouTubeUrl(input: string): ParsedYouTubeLink | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  let videoId = '';

  if (host === 'youtu.be') {
    videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v') ?? '';
    } else if (
      parsed.pathname.startsWith('/embed/') ||
      parsed.pathname.startsWith('/shorts/') ||
      parsed.pathname.startsWith('/live/')
    ) {
      videoId = parsed.pathname.split('/').filter(Boolean)[1] ?? '';
    }
  } else {
    return null;
  }

  if (!YOUTUBE_ID_RE.test(videoId)) {
    return null;
  }

  return {
    videoId,
    normalizedUrl: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
}

export function getYouTubeThumbnail(videoId: string): string {
  if (!YOUTUBE_ID_RE.test(videoId)) return '';
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export async function fetchYouTubeMetadata(videoId: string): Promise<{
  title: string;
  authorName: string;
  thumbnailUrl: string;
}> {
  if (!YOUTUBE_ID_RE.test(videoId)) {
    return { title: '', authorName: '', thumbnailUrl: '' };
  }
  try {
    const res = await fetch(`/api/youtube-oembed?id=${encodeURIComponent(videoId)}`);
    if (!res.ok) {
      return {
        title: '',
        authorName: '',
        thumbnailUrl: getYouTubeThumbnail(videoId),
      };
    }
    const data = (await res.json()) as {
      title?: string;
      authorName?: string;
      thumbnailUrl?: string;
    };
    return {
      title: (data.title ?? '').slice(0, 160),
      authorName: (data.authorName ?? '').slice(0, 80),
      thumbnailUrl: getYouTubeThumbnail(videoId),
    };
  } catch {
    return {
      title: '',
      authorName: '',
      thumbnailUrl: getYouTubeThumbnail(videoId),
    };
  }
}

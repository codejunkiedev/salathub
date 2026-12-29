import type { Post } from '@/types';
import { FullScreenImage } from '../shared';

interface PostsDisplayProps {
  post: Post;
}

/**
 * Displays a post image in full screen
 */
export function PostsDisplay({ post }: PostsDisplayProps) {
  if (!post || !post.image_url) return null;

  return <FullScreenImage src={post.image_url} alt={post.title} />;
}

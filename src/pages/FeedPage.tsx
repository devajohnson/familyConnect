import { useEffect, useState } from 'react';
import { useFamilyStore } from '../store/familyStore';
import { useFeedStore } from '../store/feedStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { Textarea } from '../components/ui/Textarea';
import { formatRelativeTime } from '../lib/utils';
import type { ReactionType } from '../types';
import {
  ThumbsUp,
  Heart,
  Smile,
  Frown,
  MessageCircle,
  Share2,
  MoreHorizontal,
  Image,
  Video,
  Calendar,
  Users,
  Globe
} from 'lucide-react';

const reactions: { type: ReactionType; icon: typeof ThumbsUp; color: string; label: string }[] = [
  { type: 'like', icon: ThumbsUp, color: 'text-blue-500', label: 'Like' },
  { type: 'love', icon: Heart, color: 'text-red-500', label: 'Love' },
  { type: 'haha', icon: Smile, color: 'text-yellow-500', label: 'Haha' },
  { type: 'wow', icon: Smile, color: 'text-orange-500', label: 'Wow' },
  { type: 'sad', icon: Frown, color: 'text-yellow-500', label: 'Sad' },
  { type: 'angry', icon: Frown, color: 'text-red-600', label: 'Angry' }
];

export function FeedPage() {
  const { currentFamily, loading: familyLoading } = useFamilyStore();
  const { posts, loading, fetchPosts, createPost, addReaction, removeReaction, addComment, fetchComments } = useFeedStore();
  const [postContent, setPostContent] = useState('');
  const [showReactions, setShowReactions] = useState<string | null>(null);
  const [expandedComments, setExpandedComments] = useState<string[]>([]);
  const [commentContent, setCommentContent] = useState<Record<string, string>>({});
  const [visibility, setVisibility] = useState<'family' | 'parents' | 'children' | 'siblings' | 'spouse' | 'only_me'>('family');

  useEffect(() => {
    if (currentFamily?.id) {
      fetchPosts(currentFamily.id, true);
    }
  }, [currentFamily?.id, fetchPosts]);

  const handleCreatePost = async () => {
    if (!postContent.trim() || !currentFamily) return;

    try {
      await createPost(currentFamily.id, postContent, [], visibility);
      setPostContent('');
    } catch (error) {
      console.error('Failed to create post:', error);
    }
  };

  const handleReaction = async (postId: string, reactionType: ReactionType, currentUserReaction?: ReactionType) => {
    if (currentUserReaction === reactionType) {
      await removeReaction(postId);
    } else {
      await addReaction(postId, reactionType);
    }
    setShowReactions(null);
  };

  const toggleComments = async (postId: string) => {
    if (expandedComments.includes(postId)) {
      setExpandedComments(prev => prev.filter(id => id !== postId));
    } else {
      await fetchComments(postId);
      setExpandedComments(prev => [...prev, postId]);
    }
  };

  const handleAddComment = async (postId: string) => {
    const content = commentContent[postId];
    if (!content?.trim()) return;
    await addComment(postId, content);
    setCommentContent(prev => ({ ...prev, [postId]: '' }));
  };

  if (familyLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!currentFamily) {
    return (
      <Card className="text-center py-12">
        <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Welcome to FamilyConnect!</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Create or join a family to start sharing moments with your loved ones.
        </p>
        <div className="flex gap-4 justify-center">
          <Button onClick={() => window.location.href = '/family'}>
            Create Family
          </Button>
          <Button variant="outline" onClick={() => window.location.href = '/family'}>
            Join Family
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card padding="lg">
        <div className="flex gap-4">
          <Avatar name="You" size="md" />
          <div className="flex-1">
            <Textarea
              placeholder={`Share something with ${currentFamily.name}...`}
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              className="min-h-[80px]"
            />
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-2">
                <button className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700">
                  <Image className="w-5 h-5 text-green-500" />
                  Photo
                </button>
                <button className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700">
                  <Video className="w-5 h-5 text-red-500" />
                  Video
                </button>
                <button className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700">
                  <Calendar className="w-5 h-5 text-orange-500" />
                  Event
                </button>
              </div>
              <div className="flex items-center gap-4">
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as typeof visibility)}
                  className="text-sm rounded-lg border-none bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                >
                  <option value="family">Entire Family</option>
                  <option value="parents">Parents Only</option>
                  <option value="children">Children Only</option>
                  <option value="siblings">Siblings Only</option>
                  <option value="spouse">Spouse Only</option>
                  <option value="only_me">Only Me</option>
                </select>
                <Button onClick={handleCreatePost} loading={loading} size="sm">
                  Post
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {posts.length === 0 ? (
        <Card className="text-center py-12">
          <div className="text-gray-500 dark:text-gray-400">
            No posts yet. Be the first to share something!
          </div>
        </Card>
      ) : (
        posts.map(post => (
          <Card key={post.id} padding="none">
            <div className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Avatar src={post.author.avatar_url} name={post.author.full_name} />
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {post.author.full_name}
                    </h3>
                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                      <span>{formatRelativeTime(post.created_at)}</span>
                      <span>·</span>
                      <Globe className="w-4 h-4" />
                    </div>
                  </div>
                </div>
                <button className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                  <MoreHorizontal className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {post.content && (
                <p className="mt-4 text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                  {post.content}
                </p>
              )}

              {post.media_urls && post.media_urls.length > 0 && (
                <div className="mt-4 -mx-4">
                  <img
                    src={post.media_urls[0]}
                    alt="Post media"
                    className="w-full max-h-96 object-cover"
                  />
                </div>
              )}

              {(Object.values(post.reaction_counts).some(c => c > 0) || post.comment_count > 0) && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-1">
                    {Object.entries(post.reaction_counts)
                      .filter(([_, count]) => count > 0)
                      .slice(0, 3)
                      .map(([type]) => {
                        const reaction = reactions.find(r => r.type === type);
                        const Icon = reaction?.icon || ThumbsUp;
                        return (
                          <span key={type} className={"w-5 h-5 " + (reaction?.color || '')}>
                            <Icon className="w-5 h-5" />
                          </span>
                        );
                      })}
                    <span className="text-sm text-gray-600 dark:text-gray-400 ml-1">
                      {Object.values(post.reaction_counts).reduce((a, b) => a + b, 0)}
                    </span>
                  </div>
                  {post.comment_count > 0 && (
                    <button
                      onClick={() => toggleComments(post.id)}
                      className="text-sm text-gray-600 dark:text-gray-400 hover:underline"
                    >
                      {post.comment_count} comment{post.comment_count !== 1 ? 's' : ''}
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-around px-2 py-2 border-t border-gray-200 dark:border-gray-700">
              <div className="relative">
                {showReactions === post.id && (
                  <div className="absolute bottom-full left-0 mb-2 flex gap-1 p-2 bg-white dark:bg-gray-800 rounded-full shadow-lg border border-gray-200 dark:border-gray-700">
                    {reactions.map(reaction => (
                      <button
                        key={reaction.type}
                        onClick={() => handleReaction(post.id, reaction.type, post.user_reaction)}
                        className={"p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 " + reaction.color}
                        title={reaction.label}
                      >
                        <reaction.icon className="w-5 h-5" />
                      </button>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => setShowReactions(showReactions === post.id ? null : post.id)}
                  className={"flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 " +
                    (post.user_reaction ? reactions.find(r => r.type === post.user_reaction)?.color + ' font-semibold' : 'text-gray-600 dark:text-gray-400')}
                >
                  {post.user_reaction ? (
                    <>
                      {reactions.find(r => r.type === post.user_reaction)?.label}
                    </>
                  ) : (
                    <>
                      <ThumbsUp className="w-5 h-5" />
                      Like
                    </>
                  )}
                </button>
              </div>

              <button
                onClick={() => toggleComments(post.id)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <MessageCircle className="w-5 h-5" />
                Comment
              </button>

              <button className="flex items-center gap-2 px-4 py-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700">
                <Share2 className="w-5 h-5" />
                Share
              </button>
            </div>

            {expandedComments.includes(post.id) && (
              <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
                <div className="flex gap-3">
                  <Avatar name="You" size="sm" />
                  <div className="flex-1 flex gap-2">
                    <input
                      type="text"
                      placeholder="Write a comment..."
                      value={commentContent[post.id] || ''}
                      onChange={(e) => setCommentContent(prev => ({ ...prev, [post.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleAddComment(post.id);
                        }
                      }}
                      className="flex-1 px-3 py-2 rounded-full bg-gray-100 dark:bg-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {post.comments?.map(comment => (
                  <div key={comment.id} className="flex gap-3">
                    <Avatar
                      src={comment.author?.avatar_url}
                      name={comment.author?.full_name || 'Unknown'}
                      size="sm"
                    />
                    <div className="flex-1">
                      <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2">
                        <p className="font-medium text-sm text-gray-900 dark:text-white">
                          {comment.author?.full_name}
                        </p>
                        <p className="text-sm text-gray-700 dark:text-gray-300">{comment.content}</p>
                      </div>
                      <div className="flex gap-4 mt-1 text-xs text-gray-500 dark:text-gray-400">
                        <span>{formatRelativeTime(comment.created_at)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/api";
import { getMyId } from "../api/user";

const PAGE_SIZE = 10;

function PostCard({ post, myId, onDelete }) {
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [liked, setLiked] = useState(post.likedByMe);
  const [commentCount, setCommentCount] = useState(post.commentCount);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");

  const toggleLike = async () => {
    const res = await api.post(`/posts/${post.id}/like`);
    setLiked(res.data.liked);
    setLikeCount(res.data.likeCount);
  };

  const toggleComments = async () => {
    if (!showComments) {
      const res = await api.get(`/posts/${post.id}/comments`);
      setComments(res.data);
    }
    setShowComments(!showComments);
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const res = await api.post(`/posts/${post.id}/comments`, { content: text });
    setComments([...comments, res.data]);
    setCommentCount(commentCount + 1);
    setText("");
  };

  const deleteComment = async (commentId) => {
    await api.delete(`/posts/${post.id}/comments/${commentId}`);
    setComments(comments.filter((c) => c.id !== commentId));
    setCommentCount(commentCount - 1);
  };

  return (
    <div className="card">
      <div className="row">
        <div className="avatar">{post.authorName.charAt(0).toUpperCase()}</div>
        <div>
          <Link to={`/profile/${post.userId}`}><strong>{post.authorName}</strong></Link>
          <div className="muted">{new Date(post.createdAt + "Z").toLocaleString()}</div>
        </div>
      </div>

      <p>{post.content}</p>
      {post.imageUrl && <img className="post-image" src={post.imageUrl} alt="post" />}

      <div className="post-actions">
        <button onClick={toggleLike}>
          {liked ? "❤️ Liked" : "🤍 Like"} ({likeCount})
        </button>
        <button onClick={toggleComments}>💬 Comments ({commentCount})</button>
        {post.userId === myId && (
          <button className="btn-danger" style={{ marginLeft: "auto" }} onClick={() => onDelete(post.id)}>
            Delete
          </button>
        )}
      </div>

      {showComments && (
        <div style={{ marginTop: 12 }}>
          {comments.length === 0 && <span className="muted">No comments yet.</span>}
          {comments.map((c) => (
            <div key={c.id} className="comment row spread">
              <span><strong>{c.authorName}:</strong> {c.content}</span>
              {(c.userId === myId || post.userId === myId) && (
                <button className="btn-danger" onClick={() => deleteComment(c.id)}>
                  ✕
                </button>
              )}
            </div>
          ))}
          <form onSubmit={addComment} className="row" style={{ marginTop: 8 }}>
            <input
              style={{ marginBottom: 0 }}
              placeholder="Write a comment..."
              value={text}
              maxLength={500}
              onChange={(e) => setText(e.target.value)}
            />
            <button type="submit" className="btn-primary">Send</button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function Feed() {
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState("");
  const [image, setImage] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("following");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const navigate = useNavigate();
  const myId = getMyId();

  const endpoint = tab === "following" ? "/posts/following" : "/posts";

  const fetchPage = async (p) => {
    const res = await api.get(`${endpoint}?page=${p}&pageSize=${PAGE_SIZE}`);
    return res.data;
  };

  // Load the first page whenever the tab changes
  useEffect(() => {
    const load = async () => {
      try {
        setError("");
        const data = await fetchPage(1);
        setPosts(data);
        setPage(1);
        setHasMore(data.length === PAGE_SIZE);
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.clear();
          navigate("/login");
        } else {
          setError("Could not load posts.");
        }
      }
    };
    load();
  }, [tab]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await fetchPage(page + 1);
      // skip posts that are already on screen
      setPosts((prev) => {
        const ids = new Set(prev.map((p) => p.id));
        return [...prev, ...data.filter((p) => !ids.has(p.id))];
      });
      setPage(page + 1);
      setHasMore(data.length === PAGE_SIZE);
    } catch (err) {
      setError("Could not load more posts.");
    }
    setLoadingMore(false);
  };

  const createPost = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    const formEl = e.target;
    try {
      setError("");
      let imageUrl = null;
      if (image) {
        const form = new FormData();
        form.append("file", image);
        const up = await api.post("/upload", form);
        imageUrl = up.data.url;
      }
      const res = await api.post("/posts", { content, imageUrl });
      setPosts([res.data, ...posts]);
      setContent("");
      setImage(null);
      formEl.reset();
    } catch (err) {
      const msg = err.response?.data;
      setError(typeof msg === "string" ? msg : "Could not create post.");
    }
  };

  const deletePost = async (id) => {
    try {
      await api.delete(`/posts/${id}`);
      setPosts(posts.filter((p) => p.id !== id));
    } catch (err) {
      setError("Could not delete post.");
    }
  };

  return (
    <div>
      <form onSubmit={createPost} className="card">
        <textarea
          rows={3}
          placeholder="What's on your mind?"
          value={content}
          maxLength={1000}
          onChange={(e) => setContent(e.target.value)}
        />
        <div className="row spread">
          <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
          <button type="submit" className="btn-primary">Post</button>
        </div>
      </form>

      {error && <p className="error">{error}</p>}

      <div className="tabs">
        <button className={tab === "following" ? "active" : ""} onClick={() => setTab("following")}>
          Following
        </button>
        <button className={tab === "all" ? "active" : ""} onClick={() => setTab("all")}>
          Everyone
        </button>
      </div>

      {posts.length === 0 && <p className="muted">No posts yet. Write the first one!</p>}

      {posts.map((p) => (
        <PostCard key={p.id} post={p} myId={myId} onDelete={deletePost} />
      ))}

      {hasMore && (
        <div style={{ textAlign: "center" }}>
          <button onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? "Loading..." : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}
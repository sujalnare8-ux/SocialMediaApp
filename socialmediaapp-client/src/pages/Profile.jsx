import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/api";

export default function Profile() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setError("");
      const p = await api.get(`/users/${id}`);
      setProfile(p.data);
      setDisplayName(p.data.displayName);
      setBio(p.data.bio || "");
      const res = await api.get(`/users/${id}/posts`);
      setPosts(res.data);
    } catch (err) {
      setError("Could not load this profile.");
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const toggleFollow = async () => {
    const res = await api.post(`/users/${id}/follow`);
    setProfile({
      ...profile,
      isFollowing: res.data.following,
      followerCount: res.data.followerCount,
    });
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      setError("");
      let profileImageUrl = null;
      if (photo) {
        const form = new FormData();
        form.append("file", photo);
        const up = await api.post("/upload", form);
        profileImageUrl = up.data.url;
      }
      const res = await api.put("/users/me", { displayName, bio, profileImageUrl });
      localStorage.setItem("displayName", displayName);
      setProfile({
        ...profile,
        displayName,
        bio,
        profileImageUrl: res.data.profileImageUrl,
      });
      setPhoto(null);
      setEditing(false);
    } catch (err) {
      const msg = err.response?.data;
      setError(typeof msg === "string" ? msg : "Could not save profile.");
    }
  };

  if (!profile && error) return <p className="error">{error}</p>;
  if (!profile) return <p className="muted">Loading...</p>;

  return (
    <div>
      <div className="card">
        <div className="row">
          {profile.profileImageUrl ? (
            <img className="avatar lg" src={profile.profileImageUrl} alt="profile" />
          ) : (
            <div className="avatar lg">{profile.displayName.charAt(0).toUpperCase()}</div>
          )}
          <div>
            <h2 style={{ margin: 0 }}>{profile.displayName}</h2>
            <div className="muted">{profile.bio || "No bio yet."}</div>
          </div>
        </div>

        <div className="stats">
          <span><strong>{profile.postCount}</strong> posts</span>
          <span><strong>{profile.followerCount}</strong> followers</span>
          <span><strong>{profile.followingCount}</strong> following</span>
        </div>

        {error && <p className="error">{error}</p>}

        {profile.isMe ? (
          editing ? (
            <form onSubmit={saveProfile}>
              <input
                value={displayName}
                maxLength={50}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
              <textarea
                rows={3}
                placeholder="Write something about yourself"
                value={bio}
                maxLength={300}
                onChange={(e) => setBio(e.target.value)}
              />
              <label className="muted">Profile picture (optional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPhoto(e.target.files[0])}
              />
              <div className="row" style={{ marginTop: 10 }}>
                <button type="submit" className="btn-primary">Save</button>
                <button type="button" onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </form>
          ) : (
            <button onClick={() => setEditing(true)}>Edit profile</button>
          )
        ) : (
          <button className={profile.isFollowing ? "" : "btn-primary"} onClick={toggleFollow}>
            {profile.isFollowing ? "Unfollow" : "Follow"}
          </button>
        )}
      </div>

      <h3>Posts</h3>
      {posts.length === 0 && <p className="muted">No posts yet.</p>}
      {posts.map((p) => (
        <div key={p.id} className="card">
          <div className="muted">{new Date(p.createdAt + "Z").toLocaleString()}</div>
          <p>{p.content}</p>
          {p.imageUrl && <img className="post-image" src={p.imageUrl} alt="post" />}
          <span className="muted">{p.likeCount} likes · {p.commentCount} comments</span>
        </div>
      ))}
    </div>
  );
}
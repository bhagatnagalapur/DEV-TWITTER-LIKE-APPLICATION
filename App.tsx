import React, { useState, useEffect } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { UserProfile } from './components/UserProfile';
import { CreatePostScreen } from './components/CreatePostScreen';
import { Header } from './components/Header';
import { BottomNavigation } from './components/BottomNavigation';
import { FeedView } from './components/FeedView';
import { ProfileView } from './components/ProfileView';
import { ReportModal } from './components/ReportModal';
import { User, DevPost, MemePost, AuthForm, Comment } from './types';
import { initialUsers, initialDevPosts, initialMemePosts } from './data/mockData';
import {
  generateToken,
  sanitizeInput,
  validateEmail,
  validatePassword
} from './utils/security';

const DevConnect = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('devfeed');
  const [showAuth, setShowAuth] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [sessionExpiry, setSessionExpiry] = useState<number | null>(null);
  const [showComments, setShowComments] = useState<number | null>(null);
  const [commentText, setCommentText] = useState('');
  const [showShareMenu, setShowShareMenu] = useState<number | null>(null);
  const [showReportModal, setShowReportModal] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState('Spam');
  const [reportDetails, setReportDetails] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Auth state
  const [authForm, setAuthForm] = useState<AuthForm>({
    email: '',
    password: '',
    name: '',
    role: 'Full Stack'
  });

  // Post creation state
  const [postType, setPostType] = useState('dev');
  const [devTag, setDevTag] = useState('Bug');
  const [postContent, setPostContent] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [memeImage, setMemeImage] = useState('');
  const [memeCaption, setMemeCaption] = useState('');

  // Mock data
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [devPosts, setDevPosts] = useState<DevPost[]>(initialDevPosts);
  const [memePosts, setMemePosts] = useState<MemePost[]>(initialMemePosts);

  // Security: Session timeout (30 minutes)
  useEffect(() => {
    if (currentUser && sessionExpiry) {
      const checkSession = setInterval(() => {
        if (Date.now() > sessionExpiry) {
          alert('Session expired. Please login again.');
          handleLogout();
        }
      }, 60000); // Check every minute
      return () => clearInterval(checkSession);
    }
  }, [currentUser, sessionExpiry]);

  // Security: Rate limiting for login attempts
  useEffect(() => {
    if (isLocked) {
      const timer = setTimeout(() => {
        setIsLocked(false);
        setLoginAttempts(0);
      }, 300000); // 5 minute lockout
      return () => clearTimeout(timer);
    }
  }, [isLocked]);

  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    setSessionExpiry(null);
    setShowAuth(true);
    setActiveTab('devfeed');
  };

  const handleAuth = () => {
    // Security: Check if account is locked
    if (isLocked) {
      alert('Too many failed attempts. Account locked for 5 minutes.');
      return;
    }

    if (authMode === 'login') {
      // Security: Validate input
      if (!validateEmail(authForm.email)) {
        alert('Please enter a valid email address');
        return;
      }

      const user = users.find(
        u => u.email === authForm.email && u.password === authForm.password
      );

      if (user) {
        // Security: Generate token and set session expiry
        const token = generateToken(user.id);
        const expiry = Date.now() + 30 * 60 * 1000; // 30 minutes

        setAuthToken(token);
        setSessionExpiry(expiry);
        setCurrentUser(user);
        setShowAuth(false);
        setLoginAttempts(0);

        console.log('🔐 Security: User authenticated with token:', token);
        console.log('⏰ Session expires at:', new Date(expiry).toLocaleTimeString());
      } else {
        // Security: Track failed login attempts
        const newAttempts = loginAttempts + 1;
        setLoginAttempts(newAttempts);

        if (newAttempts >= 5) {
          setIsLocked(true);
          alert('Too many failed attempts. Account locked for 5 minutes.');
        } else {
          alert(`Invalid credentials. ${5 - newAttempts} attempts remaining.`);
        }
      }
    } else {
      // Security: Validate signup inputs
      const sanitizedName = sanitizeInput(authForm.name);
      const sanitizedEmail = sanitizeInput(authForm.email);

      if (!sanitizedName.trim()) {
        alert('Name is required');
        return;
      }

      if (!validateEmail(sanitizedEmail)) {
        alert('Please enter a valid email address');
        return;
      }

      if (!validatePassword(authForm.password)) {
        alert('Password must be at least 8 characters long');
        return;
      }

      // Check if email already exists
      if (users.find(u => u.email === sanitizedEmail)) {
        alert('Email already registered');
        return;
      }

      const newUser: User = {
        id: users.length + 1,
        name: sanitizedName,
        email: sanitizedEmail,
        password: authForm.password, // In production: hash this with bcrypt
        role: authForm.role,
        skills: [],
        bio: '',
        github: '',
        linkedin: '',
        followers: 0,
        following: 0,
        memesToday: 0,
        connections: [],
        isConnected: false
      };

      setUsers([...users, newUser]);

      // Security: Generate token and set session
      const token = generateToken(newUser.id);
      const expiry = Date.now() + 30 * 60 * 1000;

      setAuthToken(token);
      setSessionExpiry(expiry);
      setCurrentUser(newUser);
      setShowAuth(false);

      console.log('🔐 Security: New user registered with token:', token);
    }
  };

  const createPost = () => {
    // Security: Validate authentication token
    if (!authToken || !currentUser) {
      alert('Session invalid. Please login again.');
      handleLogout();
      return;
    }

    if (postType === 'dev') {
      // Security: Sanitize inputs
      const sanitizedContent = sanitizeInput(postContent);

      if (!sanitizedContent.trim()) {
        alert('Please add content to your post');
        return;
      }

      // Security: Validate content length (prevent spam)
      if (sanitizedContent.length > 5000) {
        alert('Post content too long. Maximum 5000 characters.');
        return;
      }

      const newPost: DevPost = {
        id: devPosts.length + 1,
        userId: currentUser.id,
        tag: devTag,
        content: sanitizedContent,
        code: codeSnippet.substring(0, 10000), // Limit code snippet size
        language: 'javascript',
        stars: 0,
        starredBy: [],
        comments: [],
        recodes: 0,
        recodedBy: [],
        timestamp: 'Just now'
      };
      setDevPosts([newPost, ...devPosts]);

      console.log('✅ Security: Post validated and created');
    } else {
      // Security: Check daily meme limit
      if (currentUser.memesToday >= 2) {
        alert("You've reached your daily meme limit (2 per day)");
        return;
      }

      const sanitizedCaption = sanitizeInput(memeCaption);

      if (!sanitizedCaption.trim()) {
        alert('Please add a caption to your meme');
        return;
      }

      if (sanitizedCaption.length > 500) {
        alert('Caption too long. Maximum 500 characters.');
        return;
      }

      const newMeme: MemePost = {
        id: memePosts.length + 1,
        userId: currentUser.id,
        image: memeImage || '😂',
        caption: sanitizedCaption,
        stars: 0,
        starredBy: [],
        comments: [],
        timestamp: 'Just now'
      };
      setMemePosts([newMeme, ...memePosts]);
      const updatedUsers = users.map(u =>
        u.id === currentUser.id ? { ...u, memesToday: u.memesToday + 1 } : u
      );
      setUsers(updatedUsers);
      setCurrentUser({ ...currentUser, memesToday: currentUser.memesToday + 1 });

      console.log('✅ Security: Meme validated and posted');
    }

    setShowCreatePost(false);
    setPostContent('');
    setCodeSnippet('');
    setMemeCaption('');
    setMemeImage('');
  };

  const toggleStar = (postId: number, isMeme: boolean) => {
    // Security: Validate authentication
    if (!authToken || !currentUser) {
      alert('Please login to interact with posts');
      return;
    }

    if (isMeme) {
      setMemePosts(
        memePosts.map(p => {
          if (p.id === postId) {
            const hasStarred = p.starredBy?.includes(currentUser.id);
            return {
              ...p,
              stars: hasStarred ? p.stars - 1 : p.stars + 1,
              starredBy: hasStarred
                ? p.starredBy.filter(id => id !== currentUser.id)
                : [...(p.starredBy || []), currentUser.id]
            };
          }
          return p;
        })
      );
    } else {
      setDevPosts(
        devPosts.map(p => {
          if (p.id === postId) {
            const hasStarred = p.starredBy?.includes(currentUser.id);
            return {
              ...p,
              stars: hasStarred ? p.stars - 1 : p.stars + 1,
              starredBy: hasStarred
                ? p.starredBy.filter(id => id !== currentUser.id)
                : [...(p.starredBy || []), currentUser.id]
            };
          }
          return p;
        })
      );
    }
  };

  const toggleRecode = (postId: number) => {
    // Security: Validate authentication
    if (!authToken || !currentUser) {
      alert('Please login to recode posts');
      return;
    }

    setDevPosts(
      devPosts.map(p => {
        if (p.id === postId) {
          const hasRecoded = p.recodedBy?.includes(currentUser.id);
          if (!hasRecoded) {
            // Add to feed as new post
            const originalPost = devPosts.find(post => post.id === postId);
            if (originalPost) {
              const recodedPost: DevPost = {
                ...originalPost,
                id: devPosts.length + 1,
                recodedFrom: originalPost.userId,
                timestamp: 'Just now'
              };
              setDevPosts([recodedPost, ...devPosts]);
            }
          }
          return {
            ...p,
            recodes: hasRecoded ? p.recodes - 1 : p.recodes + 1,
            recodedBy: hasRecoded
              ? p.recodedBy.filter(id => id !== currentUser.id)
              : [...(p.recodedBy || []), currentUser.id]
          };
        }
        return p;
      })
    );
  };

  const addComment = (postId: number, isMeme: boolean) => {
    // Security: Validate authentication
    if (!authToken || !currentUser) {
      alert('Please login to comment');
      return;
    }

    const sanitizedComment = sanitizeInput(commentText);
    if (!sanitizedComment.trim()) {
      alert('Comment cannot be empty');
      return;
    }

    if (sanitizedComment.length > 1000) {
      alert('Comment too long. Maximum 1000 characters.');
      return;
    }

    const newComment: Comment = {
      id: Date.now(),
      userId: currentUser.id,
      text: sanitizedComment,
      timestamp: 'Just now'
    };

    if (isMeme) {
      setMemePosts(
        memePosts.map(p =>
          p.id === postId ? { ...p, comments: [...(p.comments || []), newComment] } : p
        )
      );
    } else {
      setDevPosts(
        devPosts.map(p =>
          p.id === postId ? { ...p, comments: [...(p.comments || []), newComment] } : p
        )
      );
    }

    setCommentText('');
    console.log('✅ Comment added to post:', postId);
  };

  const sharePost = (type: string, postId: number) => {
    const postUrl = `https://devconnect.dev/post/${postId}`;

    if (type === 'copy') {
      navigator.clipboard.writeText(postUrl);
      alert('Link copied to clipboard!');
    } else if (type === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?url=${postUrl}`, '_blank');
    } else if (type === 'linkedin') {
      window.open(
        `https://www.linkedin.com/sharing/share-offsite/?url=${postUrl}`,
        '_blank'
      );
    }

    setShowShareMenu(null);
  };

  const submitReport = () => {
    if (!reportDetails.trim()) {
      alert('Please provide details for your report');
      return;
    }

    console.log('🚨 Report submitted:', {
      postId: showReportModal,
      reason: reportReason,
      details: reportDetails,
      reportedBy: currentUser?.id,
      timestamp: new Date().toISOString()
    });

    alert('Thank you for your report. Our team will review it shortly.');
    setShowReportModal(null);
    setReportReason('Spam');
    setReportDetails('');
  };

  const handleConnect = (userId: number) => {
    // Security: Validate authentication
    if (!authToken || !currentUser) {
      alert('Please login to connect with users');
      return;
    }

    if (userId === currentUser.id) {
      alert('You cannot connect with yourself');
      return;
    }

    const targetUser = users.find(u => u.id === userId);
    const isAlreadyConnected = currentUser.connections?.includes(userId);

    if (isAlreadyConnected) {
      // Disconnect
      const updatedCurrentUser = {
        ...currentUser,
        connections: currentUser.connections.filter(id => id !== userId),
        following: currentUser.following - 1
      };

      const updatedUsers = users.map(u => {
        if (u.id === currentUser.id) {
          return {
            ...u,
            connections: u.connections.filter(id => id !== userId),
            following: u.following - 1
          };
        }
        if (u.id === userId) {
          return {
            ...u,
            followers: u.followers - 1
          };
        }
        return u;
      });

      setUsers(updatedUsers);
      setCurrentUser(updatedCurrentUser);

      if (selectedUser?.id === userId && targetUser) {
        setSelectedUser({
          ...targetUser,
          followers: targetUser.followers - 1,
          isConnected: false
        });
      }

      console.log('❌ Disconnected from user:', targetUser?.name);
    } else {
      // Connect
      const updatedCurrentUser = {
        ...currentUser,
        connections: [...(currentUser.connections || []), userId],
        following: currentUser.following + 1
      };

      const updatedUsers = users.map(u => {
        if (u.id === currentUser.id) {
          return {
            ...u,
            connections: [...(u.connections || []), userId],
            following: u.following + 1
          };
        }
        if (u.id === userId) {
          return {
            ...u,
            followers: u.followers + 1
          };
        }
        return u;
      });

      setUsers(updatedUsers);
      setCurrentUser(updatedCurrentUser);

      if (selectedUser?.id === userId && targetUser) {
        setSelectedUser({
          ...targetUser,
          followers: targetUser.followers + 1,
          isConnected: true
        });
      }

      console.log('✅ Connected with user:', targetUser?.name);
    }
  };

  const savePost = (postId: number, isMeme: boolean) => {
    if (!authToken || !currentUser) {
      alert('Please login to save posts');
      return;
    }

    const isSaved = currentUser.savedPosts?.includes(postId);
    const updatedUser = {
      ...currentUser,
      savedPosts: isSaved
        ? currentUser.savedPosts.filter(id => id !== postId)
        : [...(currentUser.savedPosts || []), postId]
    };

    const updatedUsers = users.map(u => (u.id === currentUser.id ? updatedUser : u));

    setUsers(updatedUsers);
    setCurrentUser(updatedUser);
    console.log(isSaved ? '❌ Post removed from saves' : '✅ Post saved');
  };

  const deletePost = (postId: number, isMeme: boolean) => {
    if (!authToken || !currentUser) {
      alert('Please login to delete posts');
      return;
    }

    if (isMeme) {
      setMemePosts(memePosts.filter(p => p.id !== postId));
    } else {
      setDevPosts(devPosts.filter(p => p.id !== postId));
    }

    alert('Post deleted successfully');
    console.log('🗑️ Post deleted');
  };

  const editPost = (postId: number, isMeme: boolean, content: string, code?: string) => {
    if (!authToken || !currentUser) {
      alert('Please login to edit posts');
      return;
    }

    const editedAt = new Date().toLocaleTimeString();

    if (isMeme) {
      setMemePosts(
        memePosts.map(p =>
          p.id === postId
            ? {
              ...p,
              caption: content,
              editedAt,
              isEdited: true
            }
            : p
        )
      );
    } else {
      setDevPosts(
        devPosts.map(p =>
          p.id === postId
            ? {
              ...p,
              content,
              code: code || p.code,
              editedAt,
              isEdited: true
            }
            : p
        )
      );
    }

    alert('Post updated successfully');
    console.log('✏️ Post edited');
  };

  if (showAuth) {
    return (
      <AuthScreen
        authMode={authMode}
        authForm={authForm}
        isLocked={isLocked}
        loginAttempts={loginAttempts}
        onAuthModeChange={setAuthMode}
        onAuthFormChange={setAuthForm}
        onAuth={handleAuth}
      />
    );
  }

  if (selectedUser) {
    return (
      <UserProfile
        user={selectedUser}
        currentUser={currentUser!}
        onConnect={handleConnect}
        onBack={() => setSelectedUser(null)}
      />
    );
  }

  if (showCreatePost) {
    return (
      <CreatePostScreen
        currentUser={currentUser!}
        postType={postType}
        devTag={devTag}
        postContent={postContent}
        codeSnippet={codeSnippet}
        memeImage={memeImage}
        memeCaption={memeCaption}
        onPostTypeChange={setPostType}
        onDevTagChange={setDevTag}
        onPostContentChange={setPostContent}
        onCodeSnippetChange={setCodeSnippet}
        onMemeImageChange={setMemeImage}
        onMemeCaptionChange={setMemeCaption}
        onCreatePost={createPost}
        onClose={() => setShowCreatePost(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white pb-20">
      <ReportModal
        showReportModal={showReportModal}
        reportReason={reportReason}
        reportDetails={reportDetails}
        onReportReasonChange={setReportReason}
        onReportDetailsChange={setReportDetails}
        onSubmitReport={submitReport}
        onClose={() => setShowReportModal(null)}
      />

      <Header
        currentUser={currentUser!}
        authToken={authToken}
        sessionExpiry={sessionExpiry}
        onSelectUser={setSelectedUser}
        onLogout={handleLogout}
      />

      <div className="max-w-4xl mx-auto p-4">
        {activeTab !== 'profile' && (
          <FeedView
            activeTab={activeTab}
            currentUser={currentUser!}
            users={users}
            devPosts={devPosts}
            memePosts={memePosts}
            searchQuery={searchQuery}
            showComments={showComments}
            commentText={commentText}
            showShareMenu={showShareMenu}
            onSearchChange={setSearchQuery}
            onToggleStar={toggleStar}
            onToggleRecode={toggleRecode}
            onAddComment={addComment}
            onShowComments={setShowComments}
            onCommentTextChange={setCommentText}
            onSharePost={sharePost}
            onReportPost={setShowReportModal}
            onSelectUser={setSelectedUser}
            onShareMenuChange={setShowShareMenu}
            onSavePost={savePost}
            onDeletePost={deletePost}
            onEditPost={editPost}
          />
        )}

        {activeTab === 'profile' && <ProfileView currentUser={currentUser!} />}
      </div>

      <BottomNavigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onCreatePost={() => setShowCreatePost(true)}
      />
    </div>
  );
};

export default DevConnect;

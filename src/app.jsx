import React from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "./app.css";
import { BrowserRouter, NavLink, Route, Routes, Navigate } from "react-router-dom";
import { Dashboard } from "./dashboard/dashboard";
import { Planning } from "./planning/planning";
import { Schedule } from "./schedule/schedule";
import { Login } from "./login/login";



export default function App() {
    const [userName, setUserName] = React.useState('');
    const [authLoading, setAuthLoading] = React.useState(true);
    const [friendUpdates, setFriendUpdates] = React.useState([]);

    React.useEffect(() => {
        async function checkAuth() {
            try {
                const response = await fetch('/api/auth/me');

                if (response.ok) {
                    const data = await response.json();
                    setUserName(data.email);
                } else {
                    setUserName('');
                }
            } catch (error) {
                console.error('Authentication check failed:', error);
                setUserName('');
            } finally {
                setAuthLoading(false);
            }
        }

        checkAuth();
    }, []);

    React.useEffect(() => {
        setFriendUpdates([]);

        if (!userName) return;

        let cancelled = false;

        const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
        const socket = new WebSocket(
            `${protocol}://${window.location.host}/ws`
        );

        socket.onopen = async () => {
            console.log('WebSocket connected');

            try {
                const response = await fetch('/api/friends/updates');

                if (!response.ok) {
                    throw new Error('Failed to load friend updates');
                }

                const updates = await response.json();

                if (!cancelled) {
                    setFriendUpdates((previous) =>
                        [...previous, ...updates]
                            .filter((update, index, all) =>
                                all.findIndex((item) => item.id === update.id) === index
                            )
                            .slice(0, 5)
                    );
                }
            } catch (error) {
                console.error(error);
            }
        };

        socket.onmessage = (message) => {
            if (cancelled) return;

            try {
                const update = JSON.parse(message.data);

                setFriendUpdates((previous) => [
                    update,
                    ...previous.filter((item) => item.id !== update.id),
                ].slice(0, 5));
            } catch (error) {
                console.error('Failed to process friend update:', error);
            }
        };

        socket.onclose = () => {
            console.log('WebSocket disconnected');
        };

        return () => {
            cancelled = true;
            socket.close();
        };
    }, [userName]);

    return (
        <BrowserRouter>
            <div className="body">
                <header>
                    <nav className="navbar">
                        <NavLink className="nav-brand" to="/">
                            <img src="/LiveMyGospelLogoNew.png" alt="LiveMyGospel Logo" />
                            <span>LiveMyGospel</span>
                        </NavLink>

                        <div className="nav-links">
                            <NavLink to="/schedule">SCHEDULE</NavLink>
                            <NavLink to="/planning">PLANNING</NavLink>
                            <NavLink to="/login">
                                {userName ? 'ACCOUNT' : 'LOGIN'}
                            </NavLink>
                        </div>
                    </nav>
                </header>

                <Routes>
                    <Route
                        path="/"
                        element={
                            <RequireAuth userName={userName} authLoading={authLoading}>
                                <Dashboard userName={userName} friendUpdates={friendUpdates} />
                            </RequireAuth>
                        }
                    />

                    <Route
                        path="/schedule"
                        element={
                            <RequireAuth userName={userName} authLoading={authLoading}>
                                <Schedule userName={userName} />
                            </RequireAuth>
                        }
                    />

                    <Route
                        path="/planning"
                        element={
                            <RequireAuth userName={userName} authLoading={authLoading}>
                                <Planning userName={userName} />
                            </RequireAuth>
                        }
                    />

                    <Route
                        path="/login"
                        element={
                            <Login
                                userName={userName}
                                onLogin={(email) => setUserName(email)}
                                onLogout={() => setUserName('')}
                            />
                        }
                    />

                    <Route path="*" element={<NotFound />} />
                </Routes>

                <footer>
                    <p>LiveMyGospel by Taylor Richins</p>
                    <p><a href="https://github.com/if-taylor/startup">GitHub Repository</a></p>
                </footer>
            </div>
        </BrowserRouter>
    );
}

function RequireAuth({ userName, authLoading, children }) {
    if (authLoading) {
        return <div className="container mt-4">Loading...</div>;
    }

    if (!userName) {
        return <Navigate to="/login" replace />;
    }

    return children;
}

function NotFound() {
    return <main className="container-fluid bg-secondary text-center">404: Return to sender. Address unknown.</main>;
}
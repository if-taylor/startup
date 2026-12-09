const { WebSocketServer, WebSocket } = require('ws');
const database = require('./database.js');
const { randomUUID } = require('crypto');

let socketServer;

function peerProxy(httpServer) {
    socketServer = new WebSocketServer({
        server: httpServer,
        path: '/ws',
    });

    socketServer.on('connection', async (socket, req) => {
        socket.on('error', console.error);

        const cookies = req.headers.cookie || '';
        const token = cookies
            .split(';')
            .map((cookie) => cookie.trim())
            .find((cookie) => cookie.startsWith('token='))
            ?.substring(6);

        try {
            const user = token
                ? await database.userCollection.findOne({ token })
                : null;

            if (!user) {
                socket.close(1008, 'Unauthorized');
                return;
            }

            socket.email = user.email;
            socket.token = token;
            socket.isAlive = true;

            console.log(`WebSocket connected: ${socket.email}`);

            socket.on('pong', () => {
                socket.isAlive = true;
            });

            socket.on('close', () => {
                console.log(`WebSocket disconnected: ${socket.email}`);
            });
        } catch (error) {
            console.error('WebSocket authentication failed:', error);
            socket.close(1011);
        }
    });

    setInterval(() => {
        socketServer.clients.forEach((client) => {
            if (client.isAlive === false) {
                return client.terminate();
            }

            client.isAlive = false;
            client.ping();
        });
    }, 10000);
}

async function notifyFriends(goal) {
    const completedTasks = goal.tasks.filter(
        (task) => task.completed
    ).length;

    const update = {
        id: randomUUID(),
        user: goal.owner,
        goal: goal.name,
        progress: goal.tasks.length === 0
            ? 0
            : Math.round((completedTasks / goal.tasks.length) * 100),
    };

    const notifiedUsers = new Set();

    for (const socket of socketServer.clients) {
        if (socket.readyState !== WebSocket.OPEN || !socket.email) {
            continue;
        }

        const recipient = await database.userCollection.findOne({
            email: socket.email,
            token: socket.token,
            friends: goal.owner,
        });

        if (!recipient || socket.readyState !== WebSocket.OPEN) {
            continue;
        }

        if (!notifiedUsers.has(socket.email)) {
            const result = await database.userCollection.updateOne(
                { email: socket.email, token: socket.token },
                {
                    $push: {
                        friendUpdates: {
                            $each: [update],
                            $position: 0,
                            $slice: 5,
                        },
                    },
                }
            );

            if (result.matchedCount === 0) {
                continue;
            }

            notifiedUsers.add(socket.email);
        }

        if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify(update));
        }
    }
}

module.exports = { peerProxy, notifyFriends };


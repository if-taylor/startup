
const express = require('express');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');
const database = require('./database.js');
const { peerProxy, notifyFriends } = require('./peerProxy.js');

const app = express();
const authCookieName = 'token';

const port = process.argv.length > 2 ? process.argv[2] : 4000;

app.set('trust proxy', 1);
app.use(express.json());
app.use(cookieParser());
app.use(express.static('public'));

const apiRouter = express.Router();
app.use('/api', apiRouter);

// Test endpoint
apiRouter.get('/status', (req, res) => {
    res.send({ status: 'LiveMyGospel service is running' });
});

// Create a new account
apiRouter.post('/auth/create', async (req, res) => {
    const { email, password } = req.body;

    if (typeof email !== 'string' || !email.trim() ||
        typeof password !== 'string' || !password) {
        return res.status(400).send({ message: 'Email and password are required' });
    }

    const existingUser = await database.userCollection.findOne({ email });

    if (existingUser) {
        return res.status(409).send({ message: 'Account already exists' });
    }

    const user = {
        email,
        password: await bcrypt.hash(password, 10),
        token: randomUUID(),
    };

    try {
        await database.userCollection.insertOne(user);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).send({ message: 'Account already exists' });
        }
        throw error;
    }

    setAuthCookie(res, user.token, req);
    res.status(201).send({ email: user.email });
});

// Log in to an existing account
apiRouter.post('/auth/login', async (req, res) => {
    const { email, password } = req.body;

    const user = await database.userCollection.findOne({ email });

    if (!user || typeof password !== 'string' ||
        !(await bcrypt.compare(password, user.password))) {
        return res.status(401).send({ message: 'Invalid email or password' });
    }

    const token = randomUUID();

    await database.userCollection.updateOne(
        { email },
        { $set: { token } }
    );

    setAuthCookie(res, token, req);
    res.send({ email: user.email });
});

// Log out
apiRouter.delete('/auth/logout', async (req, res) => {
    const token = req.cookies[authCookieName];

    if (token) {
        await database.userCollection.updateOne(
            { token },
            { $set: { token: null } }
        );
    }

    res.clearCookie(authCookieName, { path: '/' });
    res.status(204).end();
});

// Check current authentication
apiRouter.get('/auth/me', async (req, res) => {
    const token = req.cookies[authCookieName];

    const user = token
        ? await database.userCollection.findOne({ token })
        : null;

    if (!user) {
        return res.status(401).send({ message: 'Not authenticated' });
    }

    res.send({ email: user.email });
});

// Authentication cookie helper
function setAuthCookie(res, token, req) {
    res.cookie(authCookieName, token, {
        secure: req.secure,
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24 * 7,
        path: '/',
    });
}


// Middleware to verify authentication
async function requireAuth(req, res, next) {
    try {
        const token = req.cookies[authCookieName];

        if (!token) {
            return res.status(401).send({ message: 'Not authenticated' });
        }

        const user = await database.userCollection.findOne({ token });

        if (!user) {
            return res.status(401).send({ message: 'Not authenticated' });
        }

        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
}

// GET /api/weather/location - Retrieve preferred weather location
apiRouter.get('/weather/location', requireAuth, (req, res) => {
    res.send(req.user.weatherLocation || {
        name: 'Salt Lake City, Utah, United States',
        latitude: 40.76,
        longitude: -111.89,
    });
});

// PUT /api/weather/location - Save preferred weather location
apiRouter.put('/weather/location', requireAuth, async (req, res) => {
    const { name, latitude, longitude } = req.body;

    if (
        typeof name !== 'string' ||
        !name.trim() ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
    ) {
        return res.status(400).send({
            message: 'Invalid weather location',
        });
    }

    const weatherLocation = {
        name: name.trim(),
        latitude,
        longitude,
    };

    await database.userCollection.updateOne(
        { email: req.user.email },
        { $set: { weatherLocation } }
    );

    res.send(weatherLocation);
});

// POST /api/friends - Add a friend
apiRouter.post('/friends', requireAuth, async (req, res) => {
    const { email } = req.body;

    if (typeof email !== 'string' || !email.trim()) {
        return res.status(400).send({ message: 'Email is required' });
    }

    const friendEmail = email.trim();

    if (friendEmail === req.user.email) {
        return res.status(400).send({ message: 'You cannot add yourself' });
    }

    const friend = await database.userCollection.findOne({
        email: friendEmail,
    });

    if (!friend) {
        return res.status(404).send({ message: 'User not found' });
    }

    const result = await database.userCollection.updateOne(
        { email: req.user.email },
        { $addToSet: { friends: friendEmail } }
    );

    if (result.modifiedCount === 0) {
        return res.status(409).send({ message: 'Friend already added' });
    }

    res.status(201).send({ message: 'Friend added successfully' });
});

// GET /api/friends/updates - Retrieve received goal updates
apiRouter.get('/friends/updates', requireAuth, async (req, res) => {
    res.send(req.user.friendUpdates || []);
});

function getGoalProgress(goal) {
    if (goal.tasks.length === 0) {
        return 0;
    }

    const completedTasks = goal.tasks.filter(
        (task) => task.completed
    ).length;

    return Math.round(
        (completedTasks / goal.tasks.length) * 100
    );
}

// GET /api/goals - Retrieve user's goals
apiRouter.get('/goals', requireAuth, async (req, res) => {
    const userGoals = await database.goalCollection
        .find({ owner: req.user.email }, { projection: { _id: 0 } })
        .toArray();

    res.send(userGoals);
});

// POST /api/goals - Create a new goal
apiRouter.post('/goals', requireAuth, async (req, res) => {
    const { name, dueDate, tasks, completedDate } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).send({
            message: 'Goal name is required',
        });
    }

    if (!Array.isArray(tasks) || tasks.some(
        (task) => !task ||
            typeof task.name !== 'string' ||
            !task.name.trim()
    )) {
        return res.status(400).send({
            message: 'Valid goal tasks are required',
        });
    }

    const goal = {
        id: randomUUID(),
        owner: req.user.email,
        name: name.trim(),
        dueDate: typeof dueDate === 'string' ? dueDate : '',
        tasks: tasks.map((task) => ({
            id: randomUUID(),
            name: task.name.trim(),
            completed: task.completed === true,
            autoGenerated: task.autoGenerated === true,
        })),
        completedDate: typeof completedDate === 'string'
            ? completedDate
            : null,
    };

    await database.goalCollection.insertOne(goal);
    await notifyFriends(goal).catch((error) => {
        console.error('Failed to notify friends:', error);
    });

    res.status(201).send({
        id: goal.id,
        owner: goal.owner,
        name: goal.name,
        dueDate: goal.dueDate,
        tasks: goal.tasks,
        completedDate: goal.completedDate,
    });
});

// PUT /api/goals/:id - Update an existing goal
apiRouter.put('/goals/:id', requireAuth, async (req, res) => {
    const filter = {
        id: req.params.id,
        owner: req.user.email,
    };

    const goal = await database.goalCollection.findOne(filter);

    if (!goal) {
        return res.status(404).send({
            message: 'Goal not found',
        });
    }

    const { name, dueDate, tasks, completedDate } = req.body;

    if (name !== undefined) {
        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).send({
                message: 'Goal name cannot be empty',
            });
        }
    }

    if (tasks !== undefined &&
        (!Array.isArray(tasks) || tasks.some(
            (task) => !task ||
                typeof task.name !== 'string' ||
                !task.name.trim()
        ))) {
        return res.status(400).send({
            message: 'Invalid goal tasks',
        });
    }

    const updates = {};

    if (name !== undefined) {
        updates.name = name.trim();
    }

    if (dueDate !== undefined) {
        updates.dueDate = dueDate;
    }

    if (tasks !== undefined) {
        updates.tasks = tasks.map((task) => ({
            id: task.id || randomUUID(),
            name: task.name.trim(),
            completed: task.completed === true,
            autoGenerated: task.autoGenerated === true,
        }));
    }

    if (completedDate !== undefined) {
        updates.completedDate = completedDate;
    }

    if (Object.keys(updates).length > 0) {
        await database.goalCollection.updateOne(
            filter,
            { $set: updates }
        );
    }

    const updatedGoal = await database.goalCollection.findOne(
        filter,
        { projection: { _id: 0 } }
    );

    if (updatedGoal) {
        const oldProgress = getGoalProgress(goal);
        const newProgress = getGoalProgress(updatedGoal);

        if (goal.name !== updatedGoal.name || oldProgress !== newProgress) {
            await notifyFriends(updatedGoal).catch((error) => {
                console.error('Failed to notify friends:', error);
            });
        }
    }

    res.send(updatedGoal);
});

// DELETE /api/goals/:id - Delete a goal
apiRouter.delete('/goals/:id', requireAuth, async (req, res) => {
    const result = await database.goalCollection.deleteOne({
        id: req.params.id,
        owner: req.user.email,
    });

    if (result.deletedCount === 0) {
        return res.status(404).send({
            message: 'Goal not found',
        });
    }

    res.status(204).end();
});


// GET /api/habits - Retrieve user's habits
apiRouter.get('/habits', requireAuth, async (req, res) => {
    const userHabits = await database.habitCollection
        .find({ owner: req.user.email }, { projection: { _id: 0 } })
        .toArray();

    res.send(userHabits);
});

// POST /api/habits - Create a habit
apiRouter.post('/habits', requireAuth, async (req, res) => {
    const { name, frequency } = req.body;

    if (typeof name !== 'string' || !name.trim() ||
        !frequency || !['everyDay', 'specificDays', 'timesPerWeek'].includes(frequency.type)) {
        return res.status(400).send({ message: 'Invalid habit data' });
    }

    const habit = {
        id: randomUUID(),
        owner: req.user.email,
        name: name.trim(),
        frequency,
    };

    await database.habitCollection.insertOne(habit);

    const { _id, ...responseHabit } = habit;
    res.status(201).send(responseHabit);
});

// PUT /api/habits/:id - Update a habit
apiRouter.put('/habits/:id', requireAuth, async (req, res) => {
    const { name, frequency } = req.body;

    if (typeof name !== 'string' || !name.trim() ||
        !frequency || !['everyDay', 'specificDays', 'timesPerWeek'].includes(frequency.type)) {
        return res.status(400).send({ message: 'Invalid habit data' });
    }

    const filter = {
        id: req.params.id,
        owner: req.user.email,
    };

    const result = await database.habitCollection.findOneAndUpdate(
        filter,
        { $set: { name: name.trim(), frequency } },
        { returnDocument: 'after', projection: { _id: 0 } }
    );

    if (!result) {
        return res.status(404).send({ message: 'Habit not found' });
    }

    res.send(result);
});

// DELETE /api/habits/completions - Undo completion
apiRouter.delete('/habits/completions', requireAuth, async (req, res) => {
    const { habitId, date } = req.body;

    const result = await database.completionCollection.deleteOne({
        owner: req.user.email,
        habitId,
        date,
    });

    if (result.deletedCount === 0) {
        return res.status(404).send({ message: 'Completion not found' });
    }

    res.status(204).end();
});

// DELETE /api/habits/:id - Delete a habit
apiRouter.delete('/habits/:id', requireAuth, async (req, res) => {
    const result = await database.habitCollection.deleteOne({
        id: req.params.id,
        owner: req.user.email,
    });

    if (result.deletedCount === 0) {
        return res.status(404).send({ message: 'Habit not found' });
    }

    // Remove completion history for the deleted habit
    await database.completionCollection.deleteMany({
        habitId: req.params.id,
        owner: req.user.email,
    });

    res.status(204).end();
});

// GET /api/habits/completions - Retrieve completion history
apiRouter.get('/habits/completions', requireAuth, async (req, res) => {
    const completions = await database.completionCollection
        .find({ owner: req.user.email })
        .toArray();

    const result = {};

    for (const completion of completions) {
        if (!result[completion.date]) {
            result[completion.date] = [];
        }

        result[completion.date].push(completion.habitId);
    }

    res.send(result);
});

// POST /api/habits/completions - Mark a habit complete
apiRouter.post('/habits/completions', requireAuth, async (req, res) => {
    const { habitId, date } = req.body;

    if (typeof habitId !== 'string' ||
        typeof date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).send({ message: 'Invalid completion data' });
    }

    const habit = await database.habitCollection.findOne({
        id: habitId,
        owner: req.user.email,
    });

    if (!habit) {
        return res.status(404).send({ message: 'Habit not found' });
    }

    const filter = {
        owner: req.user.email,
        habitId,
        date,
    };

    const existing = await database.completionCollection.findOne(filter);

    if (existing) {
        return res.status(409).send({ message: 'Habit already completed' });
    }

    try {
        await database.completionCollection.insertOne(filter);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).send({ message: 'Habit already completed' });
        }
        throw error;
    }

    res.status(201).send({ habitId, date });
});



// GET /api/events - Retrieve user's events
apiRouter.get('/events', requireAuth, async (req, res) => {
    const userEvents = await database.eventCollection
        .find({ owner: req.user.email }, { projection: { _id: 0 } })
        .toArray();

    res.send(userEvents);
});

// POST /api/events - Create an event
apiRouter.post('/events', requireAuth, async (req, res) => {
    const { name, date, startTime, endTime } = req.body;

    if (typeof name !== 'string' || !name.trim() ||
        typeof date !== 'string' ||
        typeof startTime !== 'string' ||
        typeof endTime !== 'string' ||
        !date || !startTime || !endTime ||
        endTime <= startTime) {
        return res.status(400).send({ message: 'Invalid event data' });
    }

    const event = {
        id: randomUUID(),
        owner: req.user.email,
        name: name.trim(),
        date,
        startTime,
        endTime,
    };

    await database.eventCollection.insertOne(event);

    const { _id, ...responseEvent } = event;
    res.status(201).send(responseEvent);
});

// PUT /api/events/:id - Update an event
apiRouter.put('/events/:id', requireAuth, async (req, res) => {
    const { name, date, startTime, endTime } = req.body;

    if (typeof name !== 'string' || !name.trim() ||
        typeof date !== 'string' ||
        typeof startTime !== 'string' ||
        typeof endTime !== 'string' ||
        !date || !startTime || !endTime ||
        endTime <= startTime) {
        return res.status(400).send({ message: 'Invalid event data' });
    }

    const filter = {
        id: req.params.id,
        owner: req.user.email,
    };

    const updatedEvent = await database.eventCollection.findOneAndUpdate(
        filter,
        {
            $set: {
                name: name.trim(),
                date,
                startTime,
                endTime,
            },
        },
        {
            returnDocument: 'after',
            projection: { _id: 0 },
        }
    );

    if (!updatedEvent) {
        return res.status(404).send({ message: 'Event not found' });
    }

    res.send(updatedEvent);
});

// DELETE /api/events/:id - Delete an event
apiRouter.delete('/events/:id', requireAuth, async (req, res) => {
    const result = await database.eventCollection.deleteOne({
        id: req.params.id,
        owner: req.user.email,
    });

    if (result.deletedCount === 0) {
        return res.status(404).send({ message: 'Event not found' });
    }

    res.status(204).end();
});

// Handle unexpected server and database errors
app.use((error, req, res, next) => {
    console.error('Server error:', error);

    if (res.headersSent) {
        return next(error);
    }

    res.status(500).send({
        message: 'An unexpected server error occurred',
    });
});

// Connect to MongoDB before starting the Express server
async function startServer() {
    try {
        await database.connectDatabase();

        const httpService = app.listen(port, () => {
            console.log(`LiveMyGospel service listening on port ${port}`);
        });

        peerProxy(httpService);

    } catch (error) {
        console.error('Database connection failed:', error.message);
        process.exit(1);
    }
}

startServer();
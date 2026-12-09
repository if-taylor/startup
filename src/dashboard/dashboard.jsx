import React from 'react';

export function Dashboard({ userName, friendUpdates }) {
    const [habits, setHabits] = React.useState([]);
    const [habitError, setHabitError] = React.useState('');

    const [goals, setGoals] = React.useState([]);
    const [goalError, setGoalError] = React.useState('');

    const [events, setEvents] = React.useState([]);

    const [habitCompletions, setHabitCompletions] = React.useState({});
    const [completionsLoading, setCompletionsLoading] = React.useState(true);

    const upcomingEvents = [...events]
        .filter((event) => {
            const eventDateTime = new Date(
                `${event.date}T${event.startTime}`
            );

            return eventDateTime >= new Date();
        })
        .sort((a, b) => {
            const first = new Date(`${a.date}T${a.startTime}`);
            const second = new Date(`${b.date}T${b.startTime}`);

            return first - second;
        })
        .slice(0, 3);

    const [weather, setWeather] = React.useState(null);
    const [weatherLocation, setWeatherLocation] = React.useState(null);
    const [showLocationSearch, setShowLocationSearch] = React.useState(false);
    const [citySearch, setCitySearch] = React.useState('');
    const [cityResults, setCityResults] = React.useState([]);
    const [weatherError, setWeatherError] = React.useState('');

    const [showAddFriend, setShowAddFriend] = React.useState(false);
    const [friendEmail, setFriendEmail] = React.useState('');
    const [friendMessage, setFriendMessage] = React.useState('');
    const [friendError, setFriendError] = React.useState('');

    React.useEffect(() => {
        let cancelled = false;

        async function loadHabits() {
            try {
                const response = await fetch('/api/habits');

                if (!response.ok) {
                    throw new Error('Failed to load habits');
                }

                const data = await response.json();

                if (!cancelled) {
                    setHabits(data);
                    setHabitError('');
                }
            } catch (error) {
                if (!cancelled) {
                    setHabitError(error.message);
                }
            }
        }

        loadHabits();

        return () => {
            cancelled = true;
        };
    }, [userName]);

    React.useEffect(() => {
        let cancelled = false;

        async function loadCompletions() {
            setCompletionsLoading(true);

            try {
                const response = await fetch('/api/habits/completions');

                if (!response.ok) {
                    throw new Error('Failed to load habit completions');
                }

                const data = await response.json();

                if (!cancelled) {
                    setHabitCompletions(data);
                    setHabitError('');
                }
            } catch (error) {
                if (!cancelled) {
                    setHabitError(error.message);
                }
            } finally {
                if (!cancelled) {
                    setCompletionsLoading(false);
                }
            }
        }

        loadCompletions();

        return () => {
            cancelled = true;
        };
    }, [userName]);

    React.useEffect(() => {
        let cancelled = false;

        async function loadGoals() {
            try {
                const response = await fetch('/api/goals');

                if (!response.ok) {
                    throw new Error('Failed to load goals');
                }

                const data = await response.json();

                if (!cancelled) {
                    setGoals(data);
                    setGoalError('');
                }
            } catch (error) {
                if (!cancelled) {
                    setGoalError(error.message);
                }
            }
        }

        loadGoals();

        return () => {
            cancelled = true;
        };
    }, [userName]);

    React.useEffect(() => {
        let cancelled = false;

        setWeatherLocation(null);
        setWeather(null);

        async function loadLocation() {
            try {
                const response = await fetch('/api/weather/location');

                if (!response.ok) {
                    throw new Error('Failed to load weather location');
                }

                const location = await response.json();

                if (!cancelled) {
                    setWeatherLocation(location);
                }
            } catch (error) {
                if (!cancelled) {
                    setWeatherError(error.message);
                }
            }
        }

        loadLocation();

        return () => {
            cancelled = true;
        };
    }, [userName]);

    React.useEffect(() => {
        if (!weatherLocation) return;

        let cancelled = false;

        async function loadWeather() {
            setWeather(null);
            setWeatherError('');

            try {
                const { latitude, longitude, name } = weatherLocation;

                const response = await fetch(
                    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&temperature_unit=fahrenheit`
                );

                if (!response.ok) {
                    throw new Error('Weather request failed');
                }

                const data = await response.json();

                const weatherCodes = {
                    0: 'Clear sky',
                    1: 'Mostly clear',
                    2: 'Partly cloudy',
                    3: 'Overcast',
                    45: 'Foggy',
                    48: 'Foggy',
                    51: 'Light drizzle',
                    53: 'Drizzle',
                    55: 'Heavy drizzle',
                    61: 'Light rain',
                    63: 'Rain',
                    65: 'Heavy rain',
                    71: 'Light snow',
                    73: 'Snow',
                    75: 'Heavy snow',
                    95: 'Thunderstorm',
                };

                if (!cancelled) {
                    setWeather({
                        temperature: Math.round(data.current.temperature_2m),
                        condition: weatherCodes[data.current.weather_code] || 'Mixed conditions',
                        location: name,
                    });
                }
            } catch (error) {
                if (!cancelled) {
                    setWeatherError(error.message);
                }
            }
        }

        loadWeather();

        return () => {
            cancelled = true;
        };
    }, [weatherLocation]);

    React.useEffect(() => {
        let cancelled = false;

        async function loadEvents() {
            try {
                const response = await fetch('/api/events');

                if (!response.ok) {
                    throw new Error('Failed to load events');
                }

                const data = await response.json();

                if (!cancelled) {
                    setEvents(data);
                }
            } catch (error) {
                console.error('Failed to load events:', error);
            }
        }

        loadEvents();

        return () => {
            cancelled = true;
        };
    }, [userName]);

    async function searchCities(event) {
        event.preventDefault();

        setWeatherError('');
        setCityResults([]);

        try {
            const response = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(citySearch.trim())}&count=5&language=en&format=json`
            );

            if (!response.ok) {
                throw new Error('Location search failed');
            }

            const data = await response.json();

            setCityResults(data.results || []);

            if (!data.results?.length) {
                setWeatherError('No matching locations found');
            }
        } catch (error) {
            setWeatherError(error.message);
        }
    }

    async function selectCity(city) {
        setWeatherError('');

        const location = {
            name: [...new Set([city.name, city.admin1, city.country]
                .filter(Boolean))].join(', '),
            latitude: city.latitude,
            longitude: city.longitude,
        };

        try {
            const response = await fetch('/api/weather/location', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(location),
            });

            if (!response.ok) {
                throw new Error('Failed to save location');
            }

            setWeatherLocation(await response.json());
            setShowLocationSearch(false);
            setCitySearch('');
            setCityResults([]);
        } catch (error) {
            setWeatherError(error.message);
        }
    }

    async function addFriend(event) {
        event.preventDefault();

        setFriendError('');
        setFriendMessage('');

        try {
            const response = await fetch('/api/friends', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: friendEmail.trim(),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }

            setFriendMessage('Friend added successfully!');
            setFriendEmail('');
        } catch (error) {
            setFriendError(error.message);
        }
    }

    function getDateKey(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }

    function getTodayKey() {
        return getDateKey();
    }

    function isHabitDueOnDate(habit, date) {
        if (habit.frequency.type === 'everyDay') {
            return true;
        }

        if (habit.frequency.type === 'specificDays') {
            const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            const dayName = dayNames[date.getDay()];

            return habit.frequency.days.includes(dayName);
        }

        if (habit.frequency.type === 'timesPerWeek') {
            return true;
        }

        return false;
    }

    function getStartOfWeek(date = new Date()) {
        const start = new Date(date);
        const day = start.getDay();

        const difference = day === 0 ? -6 : 1 - day;

        start.setDate(start.getDate() + difference);
        start.setHours(0, 0, 0, 0);

        return start;
    }

    function getHabitWeeklyCompletions(habitId) {
        const startOfWeek = getStartOfWeek();
        let count = 0;

        for (let i = 0; i < 7; i++) {
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + i);

            const dateKey = getDateKey(date);

            if (habitCompletions[dateKey]?.includes(habitId)) {
                count++;
            }
        }

        return count;
    }

    function isHabitDueToday(habit) {
        const today = new Date();

        if (habit.frequency.type === 'timesPerWeek') {
            const completedThisWeek = getHabitWeeklyCompletions(habit.id);

            return completedThisWeek < habit.frequency.count;
        }

        return isHabitDueOnDate(habit, today);
    }

    function isHabitCompleteToday(habitId) {
        const today = getTodayKey();

        return habitCompletions[today]?.includes(habitId) ?? false;
    }

    async function toggleHabitCompletion(habitId) {
        if (completionsLoading) {
            return;
        }

        const today = getTodayKey();
        const alreadyCompleted = isHabitCompleteToday(habitId);

        try {
            setHabitError('');

            const response = await fetch('/api/habits/completions', {
                method: alreadyCompleted ? 'DELETE' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    habitId,
                    date: today,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to update habit completion');
            }

            setHabitCompletions((previous) => {
                const completedToday = previous[today] || [];

                const updated = alreadyCompleted
                    ? completedToday.filter((id) => id !== habitId)
                    : [...completedToday, habitId];

                return {
                    ...previous,
                    [today]: updated,
                };
            });
        } catch (error) {
            setHabitError(error.message);
        }
    }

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

    function isGoalComplete(goal) {
        return goal.tasks.length > 0 &&
            goal.tasks.every((task) => task.completed);
    }


    async function toggleGoalTask(goalId, taskId) {
        const goal = goals.find((goal) => goal.id === goalId);

        if (!goal) {
            return;
        }

        const wasComplete = isGoalComplete(goal);

        const updatedTasks = goal.tasks.map((task) =>
            task.id === taskId
                ? { ...task, completed: !task.completed }
                : task
        );

        const updatedGoal = {
            ...goal,
            tasks: updatedTasks,
        };

        const willBeComplete = isGoalComplete(updatedGoal);

        if (!wasComplete && willBeComplete) {
            const confirmed = window.confirm(
                'Completing this task will finish the goal and move it to Past Goals. Continue?'
            );

            if (!confirmed) {
                return;
            }

            updatedGoal.completedDate = new Date().toLocaleDateString();
        }

        if (wasComplete && !willBeComplete) {
            const confirmed = window.confirm(
                'This will mark the goal as unfinished and move it back to your current Goals. Continue?'
            );

            if (!confirmed) {
                return;
            }

            updatedGoal.completedDate = null;
        }

        try {
            setGoalError('');

            const response = await fetch(`/api/goals/${goalId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    tasks: updatedGoal.tasks,
                    completedDate: updatedGoal.completedDate,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to update goal');
            }

            const savedGoal = await response.json();

            setGoals((previousGoals) =>
                previousGoals.map((currentGoal) =>
                    currentGoal.id === goalId ? savedGoal : currentGoal
                )
            );
        } catch (error) {
            setGoalError(error.message);
        }
    }

    function getNextTask(goal) {
        return goal.tasks.find((task) => !task.completed);
    }

    return (
        <main className="container mt-4">
            {/* User name will come from authentication */}
            <section className="home-welcome">
                <h2 id="welcome-heading">
                    Welcome to LiveMyGospel{userName ? `, ${userName.split('@')[0]}` : ''}!
                </h2>
                <p className="text-muted">LiveMyGospel is a scheduling and goal/habit tracking app for those who want to align their daily lives with their goals
                    for the future and who they want to become.</p>
            </section>

            {/* Habits overview */}
            {/* Habits on homepage will eventually be loaded from the database for the current user. */}
            <section className="p-4 mb-4">
                <h2 className="fw-light fs-4">Here's your overview for today.</h2>
                {habitError && <p role="alert" className="text-danger">{habitError}</p>}

                <table className="habits-table">
                    <thead>
                        <tr>
                            <th>Habit</th>
                            <th>Status</th>
                            <th>This Week</th>
                        </tr>
                    </thead>
                    <tbody>
                        {habits
                            .filter((habit) => isHabitDueToday(habit))
                            .map((habit) => (
                                <tr key={habit.id}>
                                    <td>{habit.name}</td>

                                    <td>
                                        <input
                                            type="checkbox"
                                            checked={isHabitCompleteToday(habit.id)}
                                            onChange={() => toggleHabitCompletion(habit.id)}
                                            disabled={completionsLoading}
                                        />

                                        {isHabitCompleteToday(habit.id)
                                            ? ' Complete'
                                            : ' Not complete'}
                                    </td>
                                    <td>
                                        {habit.frequency.type === 'timesPerWeek'
                                            ? `${getHabitWeeklyCompletions(habit.id)} / ${habit.frequency.count}`
                                            : `${getHabitWeeklyCompletions(habit.id)} completed`}
                                    </td>
                                </tr>
                            ))}

                        {habits.length === 0 && (
                            <tr>
                                <td colSpan="2">No habits yet</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </section>
            {/* Goals overview */}
            <section className="p-4 mb-4">
                <h2 className="fw-light fs-4">Your Goals</h2>
                {goalError && <p role="alert" className="text-danger">{goalError}</p>}

                {/* Goals will eventually be loaded from the database for the current user. */}
                <table className="goals-table">
                    <thead>
                        <tr>
                            <th>Goal</th>
                            <th>Progress</th>
                            <th>Next Task</th>
                        </tr>
                    </thead>
                    <tbody>
                        {goals
                            .filter((goal) => !isGoalComplete(goal))
                            .map((goal) => {
                                const nextTask = getNextTask(goal);

                                return (
                                    <tr key={goal.id}>
                                        <td>{goal.name}</td>

                                        <td>{getGoalProgress(goal)}%</td>

                                        <td>
                                            {nextTask && (
                                                <label>
                                                    <input
                                                        type="checkbox"
                                                        checked={nextTask.completed}
                                                        onChange={() =>
                                                            toggleGoalTask(goal.id, nextTask.id)
                                                        }
                                                    />

                                                    {' '}
                                                    {nextTask.name}
                                                </label>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                    </tbody>
                </table>

            </section>

            {/* Upcoming events */}
            <section className="p-4 mb-4">
                <h3 className="fw-light fs-4">Upcoming Events</h3>
                {/* Upcoming events will eventually be loaded from the database for the current user. */}
                {upcomingEvents.map((event) => (
                    <div className="upcoming-event" key={event.id}>
                        <h3>{event.name}</h3>

                        <p>
                            {event.date} — {event.startTime} – {event.endTime}
                        </p>
                    </div>
                ))}

                {upcomingEvents.length === 0 && (
                    <p>No upcoming events.</p>
                )}
            </section>

            {/* Weather information from a third-party service */}
            <section className="weather-card p-4 mb-4">
                <h3 className="fw-normal fs-4 mb-3">Current Weather</h3>

                {weatherLocation && (
                    <p className="mb-2">{weatherLocation.name}</p>
                )}

                {weather && (
                    <>
                        <div className="fs-1 fw-bold">
                            {weather.temperature}°F
                        </div>
                        <p className="mb-3">{weather.condition}</p>
                    </>
                )}

                {!weather && !weatherError && (
                    <p className="text-muted">Loading weather...</p>
                )}

                <div className="text-center">
                    <button
                        className={`btn ${showLocationSearch ? 'btn-secondary' : 'btn-primary'}`}
                        onClick={() => {
                            setShowLocationSearch(!showLocationSearch);
                            setCityResults([]);
                            setCitySearch('');
                        }}
                    >
                        {showLocationSearch ? 'Cancel' : 'Change Location'}
                    </button>
                </div>

                {showLocationSearch && (
                    <div className="border-top mt-3 pt-3">
                        <form onSubmit={searchCities}>
                            <label htmlFor="citySearch" className="form-label">
                                City name
                            </label>

                            <div className="input-group mb-3">
                                <input
                                    id="citySearch"
                                    className="form-control"
                                    value={citySearch}
                                    onChange={(event) => setCitySearch(event.target.value)}
                                    placeholder="Enter a city"
                                    minLength={2}
                                    required
                                />

                                <button className="btn btn-primary" type="submit">
                                    Search
                                </button>
                            </div>
                        </form>

                        <div className="list-group">
                            {cityResults.map((city) => (
                                <button
                                    key={city.id}
                                    type="button"
                                    className="list-group-item list-group-item-action"
                                    onClick={() => selectCity(city)}
                                >
                                    {[...new Set([city.name, city.admin1, city.country]
                                        .filter(Boolean))].join(', ')}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {weatherError && (
                    <p className="text-danger mt-3">{weatherError}</p>
                )}

                <div className="text-muted small mt-3">
                    Weather data by <a href="https://open-meteo.com/">Open-Meteo</a>
                </div>
            </section>

            <section className="p-4 mb-4">
                <h2 className="fw-light fs-4">My Friends' Goals</h2>

                {friendUpdates.length === 0 && (
                    <p className="text-muted">No friend updates yet.</p>
                )}

                <ul className="friends-goals">
                    {friendUpdates.map((update) => (
                        <li key={update.id}>
                            <h3>{update.goal}</h3>
                            <p>Shared by {update.user}</p>
                            <p>Progress: {update.progress}%</p>
                        </li>
                    ))}
                </ul>

                <div className="text-center">
                    <button
                        className={`btn ${showAddFriend ? 'btn-secondary' : 'btn-primary'} mb-3`}
                        onClick={() => {
                            setShowAddFriend(!showAddFriend);
                            setFriendError('');
                            setFriendMessage('');
                        }}
                    >
                        {showAddFriend ? 'Cancel' : 'Add Friend'}
                    </button>
                </div>

                {showAddFriend && (
                    <form className="border rounded p-3 mb-3" onSubmit={addFriend}>
                        <label htmlFor="friendEmail" className="form-label">
                            Enter your friend's email address
                        </label>

                        <input
                            id="friendEmail"
                            type="email"
                            className="form-control mb-2"
                            value={friendEmail}
                            onChange={(event) => setFriendEmail(event.target.value)}
                            required
                        />

                        <button type="submit" className="btn btn-primary">
                            Add Friend
                        </button>

                        {friendError && (
                            <p className="text-danger mt-2">{friendError}</p>
                        )}

                        {friendMessage && (
                            <p className="text-success mt-2">{friendMessage}</p>
                        )}
                    </form>
                )}
            </section>
        </main>
    );
}
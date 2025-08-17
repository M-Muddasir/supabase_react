import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function TodoList({ user }) {
  const [todos, setTodos] = useState([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [errorText, setErrorText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchTodos();
  }, [user]);

  const fetchTodos = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .order('inserted_at', { ascending: false });

      if (error) throw error;

      setTodos(data || []);
    } catch (error) {
      console.error('Error fetching todos:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const addTodo = async (e) => {
    e.preventDefault();

    if (!newTaskText.trim()) {
      setErrorText('Task cannot be empty');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('todos')
        .insert([{ task: newTaskText.trim(), user_id: user.id }])
        .select();

      if (error) throw error;

      setTodos([...data, ...todos]);
      setNewTaskText('');
      setErrorText('');
    } catch (error) {
      console.error('Error adding todo:', error.message);
      setErrorText(error.message);
    }
  };

  const toggleTodoCompletion = async (id, currentStatus) => {
    try {
      const { error } = await supabase
        .from('todos')
        .update({ is_complete: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      setTodos(todos.map(todo => 
        todo.id === id ? { ...todo, is_complete: !todo.is_complete } : todo
      ));
    } catch (error) {
      console.error('Error updating todo:', error.message);
    }
  };

  const deleteTodo = async (id) => {
    try {
      const { error } = await supabase
        .from('todos')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setTodos(todos.filter(todo => todo.id !== id));
    } catch (error) {
      console.error('Error deleting todo:', error.message);
    }
  };

  return (
    <div className="todo-container">
      <h1>Todo List</h1>
      <form onSubmit={addTodo} className="todo-form">
        <input
          type="text"
          placeholder="What needs to be done?"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
        />
        <button type="submit">Add</button>
      </form>
      {errorText && <p className="error">{errorText}</p>}

      {loading ? (
        <p>Loading tasks...</p>
      ) : (
        <ul className="todo-list">
          {todos.length ? (
            todos.map((todo) => (
              <li key={todo.id} className={`todo-item ${todo.is_complete ? 'completed' : ''}`}>
                <div className="todo-content">
                  <input
                    type="checkbox"
                    checked={todo.is_complete || false}
                    onChange={() => toggleTodoCompletion(todo.id, todo.is_complete)}
                  />
                  <span>{todo.task}</span>
                </div>
                <button onClick={() => deleteTodo(todo.id)} className="delete-btn">Delete</button>
              </li>
            ))
          ) : (
            <p>You don't have any tasks yet!</p>
          )}
        </ul>
      )}
    </div>
  );
}

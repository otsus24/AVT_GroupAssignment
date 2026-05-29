import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../config/supabase';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      const currentUser = await supabase.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error('Error checking auth state:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password, role) => {
    try {
      const { data, error } = await supabase.authenticateUser(username, password, role);
      
      if (error) {
        throw error;
      }
      
      await supabase.setCurrentUser(data);
      setUser(data);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const signup = async (userData) => {
    try {
      const { data: user, error } = await supabase.createUser(userData);
      
      if (error) {
        throw error;
      }
      
      // If user is a coach, automatically create their team
      if (user.role === 'coach' && userData.teamName) {
        const teamData = {
          name: userData.teamName,
          coach_id: user.id,
          coach_name: user.name,
          coach_email: user.email,
          coach_phone: userData.phoneNumber,
          description: `Team managed by ${user.name}`,
          created_at: new Date().toISOString()
        };
        
        try {
          const { data: teamResult, error: teamError } = await supabase
            .from('teams')
            .insert([teamData])
            .select();
          
          if (teamError) throw teamError;
          
          console.log('Team created for coach:', teamData.name);
        } catch (teamError) {
          console.error('Error creating team for coach:', teamError);
          // Don't fail the signup if team creation fails
        }
      }
      
      await supabase.setCurrentUser(user);
      setUser(user);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      await supabase.setCurrentUser(null);
      setUser(null);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const isAdmin = () => user?.role === 'admin';
  const isCoach = () => user?.role === 'coach';
  const isAuthenticated = () => !!user;

  const value = {
    user,
    login,
    signup,
    logout,
    isAdmin,
    isCoach,
    isAuthenticated,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 
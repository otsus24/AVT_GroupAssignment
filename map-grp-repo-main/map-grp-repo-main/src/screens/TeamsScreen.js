import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Card, SearchBar } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import { COLORS, SIZES, SHADOWS } from '../config/theme';

const TeamsScreen = ({ navigation }) => {
  const [teams, setTeams] = useState([]);
  const [filteredTeams, setFilteredTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const { user, isAdmin, isCoach } = useAuth();

  useEffect(() => {
    fetchTeams();
  }, [user]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchTeams();
    });

    return unsubscribe;
  }, [navigation]);

  const fetchTeams = async () => {
    try {
      setLoading(true);
      
      let data, error;
      
      if (isAdmin()) {
        // Admins see all teams
        const response = await supabase.from('teams').select('*').get();
        data = response.data;
        error = response.error;
      } else if (isCoach()) {
        // Coaches see only their own team
        const response = await supabase.from('teams').select('*').eq('coach_id', user.id).get();
        data = response.data;
        error = response.error;
      } else {
        data = [];
        error = null;
      }

      if (error) throw error;
      
      // Sort teams by name
      const sortedTeams = [...(data || [])].sort((a, b) => {
        return a.name.localeCompare(b.name);
      });
      
      console.log('Fetched teams:', sortedTeams);
      setTeams(sortedTeams || []);
      setFilteredTeams(sortedTeams || []);
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchTeams();
  };

  const handleSearch = (text) => {
    setSearch(text);
    
    if (text) {
      const filtered = teams.filter(
        team => team.name.toLowerCase().includes(text.toLowerCase())
      );
      setFilteredTeams(filtered);
    } else {
      setFilteredTeams(teams);
    }
  };

  const renderTeamItem = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('TeamDetails', { teamId: item.id })}
    >
      <Card containerStyle={styles.card}>
        <View style={styles.cardContent}>
          <View style={styles.teamInfo}>
            <Text style={styles.teamName}>{item.name}</Text>
            <Text style={styles.teamCategory}>Category: {item.category}</Text>
            <Text style={styles.teamDetails}>Coach: {item.coach_name || 'Not specified'}</Text>
            <Text style={styles.teamDetails}>Players: {item.player_count || 0}</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </View>
      </Card>
    </TouchableOpacity>
  );

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <Text style={styles.headerTitle}>
        {isAdmin() ? 'All Teams' : 'My Team'}
      </Text>
      {isCoach() && teams.length === 0 && (
        <View style={styles.coachNotice}>
          <Ionicons name="information-circle-outline" size={16} color={COLORS.info} />
          <Text style={styles.coachNoticeText}>
            Your team will appear here once created by an admin.
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <SearchBar
        placeholder="Search teams..."
        onChangeText={handleSearch}
        value={search}
        containerStyle={styles.searchContainer}
        inputContainerStyle={styles.searchInputContainer}
        lightTheme
        round
      />

      {loading && !refreshing ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={filteredTeams}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderTeamItem}
          contentContainerStyle={styles.listContainer}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {isCoach() && teams.length === 0 
                  ? 'Your team hasn\'t been created yet' 
                  : 'No teams found'
                }
              </Text>
            </View>
          }
          ListHeaderComponent={renderHeader}
        />
      )}

      {isAdmin() && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('TeamRegistration')}
        >
          <Ionicons name="add" size={24} color={COLORS.background} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  searchContainer: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    borderBottomWidth: 0,
    paddingHorizontal: SIZES.medium,
    marginBottom: SIZES.small,
  },
  searchInputContainer: {
    backgroundColor: '#F0F0F0',
    borderRadius: SIZES.base,
  },
  listContainer: {
    padding: SIZES.small,
  },
  card: {
    borderRadius: SIZES.base,
    marginBottom: SIZES.medium,
    padding: SIZES.medium,
    ...SHADOWS.small,
    borderColor: COLORS.border,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SIZES.small,
  },
  teamCategory: {
    fontSize: SIZES.medium,
    color: COLORS.text,
    marginBottom: SIZES.small,
  },
  teamDetails: {
    fontSize: SIZES.font,
    color: COLORS.textLight,
    marginBottom: SIZES.base / 2,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.large,
  },
  emptyText: {
    fontSize: SIZES.medium,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    right: 20,
    bottom: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 28,
    elevation: 8,
    ...SHADOWS.medium,
  },
  headerContainer: {
    padding: SIZES.medium,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  coachNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SIZES.small,
  },
  coachNoticeText: {
    fontSize: SIZES.font,
    color: COLORS.textLight,
    marginLeft: SIZES.small,
  },
});

export default TeamsScreen;

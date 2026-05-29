import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { Card, SearchBar } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import { COLORS, SIZES, SHADOWS } from '../config/theme';

const PlayersScreen = ({ navigation }) => {
  const [players, setPlayers] = useState([]);
  const [filteredPlayers, setFilteredPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Categories for filtering
  const categories = [
    'All',
    'Senior Men', 
    'Senior Women', 
    'Junior Men', 
    'Junior Women', 
    'Boys U18', 
    'Girls U18', 
    'Boys U16', 
    'Girls U16', 
    'Boys U14', 
    'Girls U14'
  ];

  useEffect(() => {
    fetchPlayers();
  }, []);

  const fetchPlayers = async () => {
    try {
      setLoading(true);
      // Get all players from local database
      const { data: playersData, error: playersError } = await supabase.from('players').select('*').get();
      if (playersError) throw playersError;
      
      // Get all teams from local database
      const { data: teamsData, error: teamsError } = await supabase.from('teams').select('*').get();
      if (teamsError) throw teamsError;
      
      // Map teams to players
      const playersWithTeams = playersData.map(player => {
        const team = teamsData.find(team => team.id === player.team_id);
        return {
          ...player,
          teams: team || null
        };
      });
      
      // Sort players by last name
      const sortedPlayers = [...playersWithTeams].sort((a, b) => {
        return a.last_name.localeCompare(b.last_name);
      });
      
      console.log('Fetched players:', sortedPlayers);
      setPlayers(sortedPlayers || []);
      setFilteredPlayers(sortedPlayers || []);
    } catch (error) {
      console.error('Error fetching players:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchPlayers();
  };

  const filterPlayers = (searchText = search, category = selectedCategory) => {
    let filtered = players;
    
    // Apply category filter
    if (category !== 'All') {
      filtered = filtered.filter(player => player.teams?.category === category);
    }
    
    // Apply search filter
    if (searchText) {
      filtered = filtered.filter(player => {
        const fullName = `${player.first_name} ${player.last_name}`.toLowerCase();
        return fullName.includes(searchText.toLowerCase()) || 
               (player.teams?.name && player.teams.name.toLowerCase().includes(searchText.toLowerCase()));
      });
    }
    
    setFilteredPlayers(filtered);
  };
  
  const handleSearch = (text) => {
    setSearch(text);
    filterPlayers(text, selectedCategory);
  };
  
  const handleCategoryFilter = (category) => {
    setSelectedCategory(category);
    filterPlayers(search, category);
  };

  const renderPlayerItem = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('PlayerDetails', { playerId: item.id })}
    >
      <Card containerStyle={styles.card}>
        <View style={styles.cardContent}>
          <View style={styles.profileImageContainer}>
            <View style={[styles.profileImage, { backgroundColor: getProfileColor(item) }]}>
              <Text style={styles.profileInitials}>
                {item.first_name.charAt(0)}{item.last_name.charAt(0)}
              </Text>
            </View>
          </View>
          <View style={styles.playerInfo}>
            <Text style={styles.playerName}>{item.first_name} {item.last_name}</Text>
            <Text style={styles.playerDetails}>
              {item.position || 'Position not specified'}
              {item.jersey_number ? ` • #${item.jersey_number}` : ''}
            </Text>
            <Text style={styles.teamName}>
              {item.teams ? item.teams.name : 'No team assigned'}
            </Text>
            {item.teams && (
              <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.teams.category) }]}>
                <Text style={styles.categoryText}>{item.teams.category}</Text>
              </View>
            )}
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </View>
      </Card>
    </TouchableOpacity>
  );
  
  // Generate a consistent color based on player name
  const getProfileColor = (player) => {
    const colors = [
      '#4CAF50', '#2196F3', '#9C27B0', '#F44336', '#FF9800', 
      '#009688', '#673AB7', '#3F51B5', '#E91E63', '#FFC107'
    ];
    const nameHash = (player.first_name + player.last_name).split('').reduce(
      (acc, char) => acc + char.charCodeAt(0), 0
    );
    return colors[nameHash % colors.length];
  };
  
  // Get color based on category
  const getCategoryColor = (category) => {
    const categoryColors = {
      'Senior Men': '#2196F3',
      'Senior Women': '#E91E63',
      'Junior Men': '#4CAF50',
      'Junior Women': '#9C27B0',
      'Boys U18': '#3F51B5',
      'Girls U18': '#FF9800',
      'Boys U16': '#009688',
      'Girls U16': '#FFC107',
      'Boys U14': '#673AB7',
      'Girls U14': '#F44336'
    };
    return categoryColors[category] || COLORS.primary;
  };

  return (
    <View style={styles.container}>
      <SearchBar
        placeholder="Search players..."
        onChangeText={handleSearch}
        value={search}
        containerStyle={styles.searchContainer}
        inputContainerStyle={styles.searchInputContainer}
        lightTheme
        round
      />
      
      <View style={styles.categoryFiltersContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryFilters}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryFilterButton,
                selectedCategory === category && styles.selectedCategoryButton,
                category !== 'All' && { backgroundColor: getCategoryColor(category) }
              ]}
              onPress={() => handleCategoryFilter(category)}
            >
              <Text 
                style={[
                  styles.categoryFilterText,
                  selectedCategory === category && styles.selectedCategoryText,
                  category !== 'All' && styles.coloredCategoryText
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading && !refreshing ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={filteredPlayers}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderPlayerItem}
          contentContainerStyle={styles.listContainer}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No players found</Text>
            </View>
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('PlayerRegistration')}
      >
        <Ionicons name="add" size={24} color={COLORS.background} />
      </TouchableOpacity>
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
  categoryFiltersContainer: {
    marginBottom: SIZES.small,
  },
  categoryFilters: {
    paddingHorizontal: SIZES.medium,
    paddingBottom: SIZES.small,
  },
  categoryFilterButton: {
    paddingHorizontal: SIZES.medium,
    paddingVertical: SIZES.base,
    borderRadius: SIZES.large,
    marginRight: SIZES.small,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  selectedCategoryButton: {
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  categoryFilterText: {
    fontSize: SIZES.font,
    color: COLORS.text,
    fontWeight: '500',
  },
  selectedCategoryText: {
    fontWeight: 'bold',
  },
  coloredCategoryText: {
    color: COLORS.background,
    fontWeight: 'bold',
  },
  profileImageContainer: {
    marginRight: SIZES.medium,
  },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.small,
  },
  profileInitials: {
    color: COLORS.background,
    fontSize: SIZES.medium,
    fontWeight: 'bold',
  },
  categoryBadge: {
    paddingHorizontal: SIZES.base,
    paddingVertical: 2,
    borderRadius: SIZES.base,
    alignSelf: 'flex-start',
    marginTop: SIZES.small / 2,
  },
  categoryText: {
    color: COLORS.background,
    fontSize: SIZES.small,
    fontWeight: 'bold',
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
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SIZES.small / 2,
  },
  playerDetails: {
    fontSize: SIZES.font,
    color: COLORS.textLight,
    marginBottom: SIZES.small / 2,
  },
  teamName: {
    fontSize: SIZES.font,
    color: COLORS.primary,
    fontWeight: 'bold',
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
});

export default PlayersScreen;

import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Modal,
  StatusBar,
  Platform,
} from 'react-native';

// --- INITIAL (static) DATA ---
const INITIAL_ADMIN_QUEUE = {
  lunch: [
    { id: 'ORD091', name: 'Gbemomotor A.', item: 'White Beans with Stew', time: '12:30 PM', status: 'READY' },
    { id: 'ORD092', name: 'Omoware O.', item: 'Porridge Beans', time: '1:00 PM', status: 'PREPARING' },
  ],
  breakfast: [
    { id: 'ORD001', name: 'Sola T.', item: 'Milk & Milo', time: '8:00 AM', status: 'READY' },
    { id: 'ORD002', name: 'Chioma E.', item: 'Bread & Egg', time: '8:15 AM', status: 'PREPARING' },
  ],
  dinner: [
    { id: 'ORD201', name: 'Tunde K.', item: 'Jollof Rice', time: '7:00 PM', status: 'READY' },
  ],
};

const INITIAL_CUSTOMER_MENU = {
  breakfast: {
    theme: 'orange',
    title: 'Breakfast',
    banner: '⚡ Pre-order breakfast!',
    items: [{ name: 'Milk & Milo with Bread and Egg', left: 80, dot: 'green', time: '8:00 AM' }],
  },
  lunch: {
    theme: 'orange',
    title: 'Lunch',
    banner: '⚡ Pre-order lunch now!',
    items: [
      { name: 'White Beans With Stew', left: 45, dot: 'yellow', time: '1:00 PM' },
      { name: 'Porridge Beans', left: 50, dot: 'green', time: '1:30 PM' },
      { name: 'Spaghetti', left: 10, dot: 'red', time: '2:00 PM' },
    ],
  },
  dinner: {
    theme: 'dinner',
    title: 'Dinner',
    banner: '⚡ Pre-order dinner now!',
    items: [
      { name: 'White Spaghetti with Stew', left: 40, dot: 'yellow', time: '7:00 PM' },
      { name: 'Jollof Spaghetti', left: 15, dot: 'red', time: '7:30 PM' },
      { name: 'Eba with Egusi Soup', left: 11, dot: 'red', time: '8:00 PM' },
    ],
  },
};

const INITIAL_CUSTOMER_ORDERS = [
  { id: 'ORD100', item: 'Milk & Milo with Bread and Egg', pickup: '8:00 AM', status: 'READY' },
  { id: 'ORD101', item: 'White Beans with Stew', pickup: '1:00 PM', status: 'PREPARING' },
];

// Theme map that matches admin counter colors
const THEME = {
  breakfast: { main: '#FFB300', light: '#FFC107' }, // admin breakfast
  lunch: { main: '#FF4433', light: '#FF7A66' },     // admin lunch (red)
  dinner: { main: '#8A2BE2', light: '#7E65CD' },    // admin dinner (purple)
};

export default function App() {
  // --- STATE MANAGEMENT ---
  const [currentView, setCurrentView] = useState('admin');

  // Admin State
  const [adminData, setAdminData] = useState(INITIAL_ADMIN_QUEUE);
  const [adminQueue, setAdminQueue] = useState('lunch');
  const [notifyVisible, setNotifyVisible] = useState(false);

  // Customer State
  const [menuData, setMenuData] = useState(INITIAL_CUSTOMER_MENU);
  const [customerOrders, setCustomerOrders] = useState(INITIAL_CUSTOMER_ORDERS);
  const [customerMeal, setCustomerMeal] = useState('lunch');
  const [customerTab, setCustomerTab] = useState('menu');

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [pickupTime, setPickupTime] = useState('12:30 PM');

  // Customer confirm toast
  const [confirmToastVisible, setConfirmToastVisible] = useState(false);
  const [confirmToastText, setConfirmToastText] = useState('');
  const confirmTimeoutRef = useRef(null);

  // --- HELPERS ---
  const isDinnerTheme = customerMeal === 'dinner';
  // use THEME map so customer view colors match admin counters
  const themeForMeal = THEME[customerMeal] || THEME.lunch;
  const currentThemeColor = currentView === 'admin' ? '#2A407D' : themeForMeal.main;

  const handleOrderPress = (item) => {
    setSelectedItem(item);
    setModalVisible(true);
  };

  // Confirm order: decrement inventory for the selected item and add to customerOrders
  // PLUS: add the same order to adminData under the matching meal so admin sees it live
  const confirmOrder = () => {
    if (!selectedItem) {
      setModalVisible(false);
      return;
    }

    // decrement the count in menuData for the currently selected meal and item name
    setMenuData((prev) => {
      const mealKey = customerMeal;
      const prevItems = Array.isArray(prev[mealKey].items) ? prev[mealKey].items : [];
      const updatedItems = prevItems.map((it) => {
        if (it.name === selectedItem.name) {
          const newLeft = Math.max(0, (Number(it.left) || 0) - 1);
          return { ...it, left: newLeft };
        }
        return it;
      });
      return { ...prev, [mealKey]: { ...prev[mealKey], items: updatedItems } };
    });

    // create new order object
    const newOrder = {
      id: `C${Date.now()}`,
      name: 'Guest', // no auth in demo; change to user name when integrated
      item: selectedItem.name,
      time: pickupTime,
      status: 'PREPARING',
    };

    // add to customerOrders (so customer sees it in their orders)
    setCustomerOrders((prev) => [ { id: newOrder.id, item: newOrder.item, pickup: newOrder.time, status: newOrder.status }, ...prev ]);

    // ADD TO ADMIN QUEUE for the same meal so admin sees it live
    setAdminData((prev) => {
      const mealKey = customerMeal;
      const prevMealArr = Array.isArray(prev[mealKey]) ? prev[mealKey] : [];
      // append new order at top
      return { ...prev, [mealKey]: [newOrder, ...prevMealArr] };
    });

    // show confirm toast (top-right)
    if (confirmTimeoutRef.current) {
      clearTimeout(confirmTimeoutRef.current);
      confirmTimeoutRef.current = null;
    }
    setConfirmToastText(`Pre-order confirmed: ${selectedItem.name}`);
    setConfirmToastVisible(true);
    confirmTimeoutRef.current = setTimeout(() => {
      setConfirmToastVisible(false);
      setConfirmToastText('');
      confirmTimeoutRef.current = null;
    }, 3000);

    // close modal
    setModalVisible(false);
  };

  // Toast notify (admin)
  const handleNotifyAll = () => {
    setNotifyVisible(true);
    setTimeout(() => setNotifyVisible(false), 3000);
  };

  // Toggle order to READY (mark ready)
  const markOrderReady = (mealKey, orderId) => {
    setAdminData((prev) => {
      const updatedMeal = prev[mealKey].map((o) => (o.id === orderId ? { ...o, status: 'READY' } : o));
      return { ...prev, [mealKey]: updatedMeal };
    });
  };

  // counts: only count orders with status === 'READY'
  const getReadyCount = (mealKey) => {
    const arr = adminData[mealKey];
    if (!Array.isArray(arr)) return 0;
    return arr.filter((o) => o.status === 'READY').length;
  };

  // --- RENDER FUNCTIONS ---

  const renderAdminView = () => {
    const queueData = adminData[adminQueue] || [];

    return (
      <View style={styles.viewContainer}>
        {/* Admin Header */}
        <View style={[styles.header, { backgroundColor: '#2A407D' }]}>
          <Text style={styles.headerTitle}>CafRuns Admin</Text>
          <Text style={styles.headerSubtitle}>Cafeteria Management</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Stats Cards (stacked: Breakfast -> Lunch -> Dinner) */}
          <View style={styles.statsContainer}>
            <View style={[styles.statCard, { backgroundColor: THEME.breakfast.main, width: '100%' }]}>
              <Text style={styles.statLabel}>Breakfast</Text>
              <Text style={styles.statCount}>{getReadyCount('breakfast')}</Text>
              <Text style={styles.statTime}>6:00 AM - 9:00 AM</Text>
            </View>

            <View style={[styles.statCard, { backgroundColor: THEME.lunch.main, width: '100%' }]}>
              <Text style={styles.statLabel}>Lunch</Text>
              <Text style={styles.statCount}>{getReadyCount('lunch')}</Text>
              <Text style={styles.statTime}>12:00 PM - 3:00 PM</Text>
            </View>

            <View style={[styles.statCard, { backgroundColor: THEME.dinner.main, width: '100%' }]}>
              <Text style={styles.statLabel}>Dinner</Text>
              <Text style={styles.statCount}>{getReadyCount('dinner')}</Text>
              <Text style={styles.statTime}>5:00 PM - 8:00 PM</Text>
            </View>
          </View>

          {/* Queue Navigation */}
          <View style={styles.pillContainer}>
            {['breakfast', 'lunch', 'dinner'].map((q) => (
              <TouchableOpacity
                key={q}
                style={[styles.pillBtn, adminQueue === q && { backgroundColor: THEME[q].main, borderColor: THEME[q].main }]}
                onPress={() => setAdminQueue(q)}
              >
                <Text style={[styles.pillText, adminQueue === q && { color: '#FFF' }]}>
                  {q.charAt(0).toUpperCase() + q.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Notify All Button */}
          <View style={styles.notifyContainer}>
            <Text style={styles.sectionTitle}>{adminQueue.charAt(0).toUpperCase() + adminQueue.slice(1)} Orders</Text>
            <TouchableOpacity style={styles.notifyBtn} onPress={handleNotifyAll}>
              <Text style={styles.notifyText}>🔔 Notify All</Text>
            </TouchableOpacity>
          </View>

          {/* Queue List */}
          <Text style={styles.sectionTitle}>Order Queue - {adminQueue}</Text>
          {queueData.length === 0 ? (
            <Text style={styles.emptyText}>No active orders.</Text>
          ) : (
            queueData.map((order) => (
              <View key={order.id} style={[styles.orderCard, order.status === 'PREPARING' && { borderLeftColor: '#3498DB' }]}>
                <View style={styles.orderHeader}>
                  <Text style={styles.orderId}>{order.id}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: order.status === 'READY' ? '#27AE60' : '#3498DB' }]}>
                    <Text style={styles.statusText}>{order.status}</Text>
                  </View>
                </View>
                <View style={styles.orderDetails}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.customerName}>{order.name}</Text>
                    <Text style={styles.orderItemName}>{order.item}</Text>
                    <Text style={styles.orderTime}>{order.time}</Text>
                  </View>

                  {order.status === 'READY' ? (
                    <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#8A2BE2' }]}>
                      <Text style={styles.actionBtnText}>Complete</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: '#27AE60' }]}
                      onPress={() => markOrderReady(adminQueue, order.id)}
                    >
                      <Text style={styles.actionBtnText}>Mark Ready</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    );
  };

  const renderCustomerView = () => {
    const mealData = menuData[customerMeal]; // use stateful menu data
    const themeColor = THEME[customerMeal]?.main || '#FF9800';
    const selectedLight = THEME[customerMeal]?.light || '#FFC107'; // chosen meal's light color

    return (
      <View style={styles.viewContainer}>
        {/* Customer Header */}
        <View style={[styles.header, { backgroundColor: themeColor, paddingBottom: 15 }]}>
          <View style={styles.customerHeaderTop}>
            <Text style={styles.headerTitle}>CafRuns</Text>
            <View style={styles.dropdownFake}>
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '600' }}>All Meals (3x) ▼</Text>
            </View>
          </View>

          {/* Meal Selector */}
          <View style={styles.pillContainer}>
            {['breakfast', 'lunch', 'dinner'].map((m) => {
              const isActive = customerMeal === m;
              // New behavior: active pill is white; the other pills use the selected meal's light color (selectedLight)
              const bgColor = isActive ? '#FFFFFF' : selectedLight;
              const textColor = isActive ? '#333' : '#FFF';
              return (
                <TouchableOpacity
                  key={m}
                  style={[styles.pillBtn, { backgroundColor: bgColor, borderColor: bgColor }]}
                  onPress={() => setCustomerMeal(m)}
                >
                  <Text style={[styles.pillText, { color: textColor }]}>
                    {m === 'breakfast' ? '☀️' : m === 'lunch' ? '🍔' : '🌙'} {m.charAt(0).toUpperCase() + m.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabBtn, customerTab === 'menu' && { borderBottomColor: themeColor }]}
            onPress={() => setCustomerTab('menu')}
          >
            <Text style={[styles.tabText, customerTab === 'menu' && { color: '#333' }]}>Menu</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, customerTab === 'orders' && { borderBottomColor: themeColor }]}
            onPress={() => setCustomerTab('orders')}
          >
            <Text style={[styles.tabText, customerTab === 'orders' && { color: '#333' }]}>Orders</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {customerTab === 'menu' ? (
            <>
              <View style={styles.banner}>
                <Text style={styles.bannerText}>{mealData.banner}</Text>
              </View>

              <View style={styles.menuHeaderRow}>
                <Text style={styles.sectionTitle}>{mealData.title} Menu</Text>
                <Text style={{ color: '#666' }}>{mealData.items.length} items</Text>
              </View>

              {mealData.items.map((item, idx) => (
                <View key={idx} style={styles.menuItemCard}>
                  <Text style={styles.menuItemName}>{item.name}</Text>
                  <View style={styles.menuItemFooter}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View
                        style={[
                          styles.dot,
                          {
                            backgroundColor:
                              item.dot === 'green' ? '#27AE60' : item.dot === 'yellow' ? '#FFC107' : '#FF4433',
                          },
                        ]}
                      />
                      <Text style={{ color: '#666', fontSize: 13 }}>{item.left} left</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.orderBtn, { backgroundColor: themeColor }]}
                      onPress={() => handleOrderPress(item)}
                    >
                      <Text style={styles.orderBtnText}>Order Now →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </>
          ) : (
            <>
              <Text style={styles.sectionTitle}>Today's Orders</Text>
              {customerOrders.map((order) => (
                <View key={order.id} style={styles.orderCard}>
                  <View style={styles.orderHeader}>
                    <Text style={styles.orderId}>{order.id}</Text>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: order.status === 'READY' ? '#27AE60' : '#3498DB' },
                      ]}
                    >
                      <Text style={styles.statusText}>{order.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.menuItemName}>{order.item}</Text>
                  <Text style={styles.orderTime}>Pickup: {order.pickup}</Text>
                </View>
              ))}
            </>
          )}
        </ScrollView>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F0F2F5' }}>
      <StatusBar backgroundColor={currentThemeColor} barStyle="light-content" />

      {/* admin notify toast */}
      {notifyVisible && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>All students have been notified for pickup ✅</Text>
        </View>
      )}

      {/* customer confirm toast (top-right) */}
      {confirmToastVisible && (
        <View style={styles.confirmToast} pointerEvents="none">
          <Text style={styles.confirmToastText}>{confirmToastText}</Text>
        </View>
      )}

      {/* App Mode Switcher (For Demo Only) */}
      <View style={styles.switcher}>
        <TouchableOpacity onPress={() => setCurrentView('admin')} style={[styles.switcherBtn, currentView === 'admin' && { backgroundColor: '#2A407D' }]}>
          <Text style={styles.switcherText}>Admin View</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setCurrentView('customer')} style={[styles.switcherBtn, currentView === 'customer' && { backgroundColor: THEME[customerMeal].main }]}>
          <Text style={styles.switcherText}>Customer View</Text>
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1 }}>
        {currentView === 'admin' ? renderAdminView() : renderCustomerView()}
      </View>

      {/* Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* modal header uses same theme color as current meal */}
            <View style={[styles.modalHeader, { backgroundColor: THEME[customerMeal].main }]}>
              <Text style={styles.modalTitle}>Confirm Order</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={{ color: '#FFF', fontSize: 24 }}>×</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              {selectedItem && (
                <>
                  <Text style={styles.modalItemName}>{selectedItem.name}</Text>
                  <View style={styles.modalTag}>
                    <Text style={{ fontSize: 12, fontWeight: 'bold' }}>
                      {customerMeal === 'breakfast' ? '☀️' : customerMeal === 'lunch' ? '🍔' : '🌙'} {customerMeal.toUpperCase()} Selection
                    </Text>
                  </View>

                  <View style={{ width: '100%', marginBottom: 20 }}>
                    <Text style={{ marginBottom: 5, color: '#666' }}>Select Pickup Time</Text>
                    <View style={styles.fakeInput}>
                      <Text>{pickupTime}</Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.confirmBtn, { backgroundColor: THEME[customerMeal].main }]}
                    onPress={confirmOrder}
                  >
                    <Text style={styles.confirmBtnText}>✓ Confirm Pre-Order</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  viewContainer: { flex: 1, backgroundColor: '#F0F2F5' },
  scrollContent: { padding: 15, paddingBottom: 50 },

  header: { padding: 20, paddingTop: Platform.OS === 'android' ? 40 : 20, paddingBottom: 30 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  customerHeaderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  dropdownFake: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },


  switcher: { flexDirection: 'row', justifyContent: 'center', backgroundColor: '#DDD', padding: 5 },
  switcherBtn: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 5, marginHorizontal: 5 },
  switcherText: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },


  statsContainer: { width: '100%', flexDirection: 'column', marginTop: -10, marginBottom: 20 },
  statCard: { width: '100%', padding: 15, borderRadius: 12, marginBottom: 12, justifyContent: 'center' },
  statLabel: { color: '#FFF', fontSize: 14, fontWeight: '500' },
  statCount: { color: '#FFF', fontSize: 28, fontWeight: 'bold', marginVertical: 2 },
  statTime: { color: 'rgba(255,255,255,0.8)', fontSize: 10 },


  pillContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  pillBtn: { flex: 1, marginHorizontal: 4, paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1 },
  pillText: { fontWeight: '600', color: '#666', fontSize: 13 },

  tabContainer: { flexDirection: 'row', backgroundColor: '#FFF', paddingHorizontal: 15 },
  tabBtn: { paddingVertical: 15, marginRight: 20, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabText: { fontSize: 16, fontWeight: '600', color: '#999' },

  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 10, marginTop: 10 },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 20 },
  banner: { backgroundColor: '#E3F2FD', padding: 12, borderRadius: 8, marginVertical: 15 },
  bannerText: { color: '#333', fontWeight: '500' },
  menuHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#EEE', paddingBottom: 10, marginBottom: 10 },

  orderCard: { backgroundColor: '#FFF', borderRadius: 10, padding: 15, marginBottom: 10, borderLeftWidth: 5, borderLeftColor: '#27AE60', elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3 },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  orderId: { fontWeight: 'bold', color: '#333' },
  statusBadge: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: 4 },
  statusText: { color: '#FFF', fontSize: 10, fontWeight: 'bold' },
  orderDetails: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  customerName: { fontWeight: 'bold', fontSize: 16, color: '#333' },
  orderItemName: { color: '#333', marginTop: 2 },
  orderTime: { color: '#888', fontSize: 12, marginTop: 2 },
  actionBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  actionBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },


  menuItemCard: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  menuItemName: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 8 },
  menuItemFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  orderBtn: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20 },
  orderBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },

 
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#FFF', borderRadius: 12, overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 15, alignItems: 'center' },
  modalTitle: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  modalBody: { padding: 25, alignItems: 'center' },
  modalItemName: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: 10, color: '#333' },
  modalTag: { backgroundColor: '#FFC107', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, marginBottom: 20 },
  fakeInput: { borderWidth: 1, borderColor: '#CCC', borderRadius: 8, padding: 12, width: '100%' },
  confirmBtn: { width: '100%', padding: 15, borderRadius: 8, alignItems: 'center' },
  confirmBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },

  notifyContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 },
  notifyBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#000' },
  notifyText: { fontSize: 14, fontWeight: 'bold', color: '#000' },
  toast: { position: 'absolute', top: 20, right: 20, backgroundColor: '#333', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 8, zIndex: 1000, elevation: 5 },
  toastText: { color: '#FFF', fontWeight: '600' },

 
  confirmToast: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 24 : 20,
    right: 16,
    backgroundColor: '#222',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 8,
    zIndex: 9999,
    elevation: 20,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 6,
  },
  confirmToastText: { color: '#FFF', fontWeight: '600' },
});

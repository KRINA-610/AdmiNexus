import 'package:flutter/material.dart';
import 'package:table_calendar/table_calendar.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Admission Calendar',
      theme: ThemeData(
        primarySwatch: Colors.blue,
      ),
      home: const AdmissionCalendarPage(),
    );
  }
}

class AdmissionCalendarPage extends StatefulWidget {
  const AdmissionCalendarPage({super.key});

  @override
  State<AdmissionCalendarPage> createState() => _AdmissionCalendarPageState();
}

class _AdmissionCalendarPageState extends State<AdmissionCalendarPage> {
  CalendarFormat _calendarFormat = CalendarFormat.month;
  DateTime _focusedDay = DateTime.now();
  DateTime? _selectedDay;

  // Normalize Date (Remove Time Component)
  DateTime normalizeDate(DateTime date) {
    return DateTime(date.year, date.month, date.day);
  }

  final Map<DateTime, List<String>> _events = {
    DateTime(2025, 3, 25): ['XYZ University Admission Opens'],
    DateTime(2025, 4, 10): ['ABC Institute Last Date for Applications'],
    DateTime(2025, 5, 5): ['DEF College Entrance Exam'],
  };

  void _addEvent() {
    TextEditingController eventController = TextEditingController();

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Add Event'),
        content: TextField(
          controller: eventController,
          decoration: const InputDecoration(hintText: 'Enter event name'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              if (eventController.text.isNotEmpty && _selectedDay != null) {
                setState(() {
                  DateTime normalizedDay = normalizeDate(_selectedDay!);
                  _events[normalizedDay] = [...(_events[normalizedDay] ?? []), eventController.text];
                });
              }
              Navigator.pop(context);
            },
            child: const Text('Add'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Admission Calendar'),
      ),
      body: Column(
        children: [
          TableCalendar(
            focusedDay: _focusedDay,
            firstDay: DateTime(2024, 1, 1),
            lastDay: DateTime(2026, 12, 31),
            calendarFormat: _calendarFormat,
            selectedDayPredicate: (day) => isSameDay(_selectedDay, day),
            onDaySelected: (selectedDay, focusedDay) {
              setState(() {
                _selectedDay = normalizeDate(selectedDay);
                _focusedDay = focusedDay;
              });
            },
            eventLoader: (day) => _events[normalizeDate(day)] ?? [],
          ),
          const SizedBox(height: 10),
          Expanded(
            child: _selectedDay != null && _events[normalizeDate(_selectedDay!)]?.isNotEmpty == true
                ? ListView.builder(
              itemCount: _events[normalizeDate(_selectedDay!)]!.length,
              itemBuilder: (context, index) {
                return ListTile(
                  leading: const Icon(Icons.event),
                  title: Text(_events[normalizeDate(_selectedDay!)]![index]),
                );
              },
            )
                : const Center(child: Text('No events on this day')),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: _addEvent,
        child: const Icon(Icons.add),
      ),
    );
  }
}

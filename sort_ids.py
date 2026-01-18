import json
import os

# Configuration
DATA_FILE = 'quiz-data.json'

def sort_quiz_data():
    """
    Reads quiz-data.json, sorts the entries by the 'id' field,
    and writes it back to the file.
    """
    if not os.path.exists(DATA_FILE):
        print(f"Error: {DATA_FILE} not found.")
        return

    try:
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # Sort based on ID string
        # Since IDs are formatted like R01, T05, etc., a simple string sort works well.
        sorted_data = sorted(data, key=lambda x: x.get('id', ''))
        
        with open(DATA_FILE, 'w', encoding='utf-8') as f:
            json.dump(sorted_data, f, indent=4, ensure_ascii=False)
            
        print(f"Successfully sorted {len(sorted_data)} items in {DATA_FILE}.")
        
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    sort_quiz_data()
